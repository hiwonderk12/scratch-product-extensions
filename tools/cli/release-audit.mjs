import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import {
    RELEASE_BASE_URL,
    plainPath,
    readNativeProductCatalogs,
    validateNativeReleaseCatalog
} from './native-releases.mjs';
import {compareSemver, computeReleaseDiff, parseSha256Sums} from './release-prepare.mjs';
import {loadIdentityHistory, compareSourceIdentities, compareCatalogIdentities,
    compareIdentityRecord, compareHistoryIdentities, readIdentityArchive} from './release-identity.mjs';

const MAX_PACKAGE_BYTES = 10 * 1024 * 1024;
const MAX_MANIFEST_BYTES = 2 * 1024 * 1024;

const runPool = async (items, concurrency, worker) => {
    const results = new Array(items.length);
    const limit = Math.max(1, Math.min(concurrency || 1, items.length || 1));
    let cursor = 0;
    await Promise.all(Array.from({length: limit}, async () => {
        while (cursor < items.length) {
            const index = cursor++;
            results[index] = await worker(items[index], index);
        }
    }));
    return results;
};

const inspectZipRecord = async (bytes, expected, expectedProfile, JSZip) => {
    if (bytes.byteLength > MAX_PACKAGE_BYTES) {
        return `ZIP 体积超过 10 MiB 上限：${expected.asset}`;
    }
    let zip;
    try {
        zip = await JSZip.loadAsync(bytes);
    } catch (error) {
        return `${expected.asset}: ZIP 解析失败（${error.message}）`;
    }
    const descriptorFile = zip.file('extension.json');
    if (!descriptorFile) return `${expected.asset}: 缺少 extension.json`;
    let descriptor;
    try {
        descriptor = JSON.parse(await descriptorFile.async('string'));
    } catch (error) {
        return `${expected.asset}: extension.json JSON 无效（${error.message}）`;
    }
    if (descriptor.format !== 'hiwonder-native-extension' || descriptor.profile !== expectedProfile) {
        return `${expected.asset}: 原生格式或 profile 不一致`;
    }
    for (const key of ['moduleId', 'version', 'libraryVersion']) {
        if (descriptor[key] !== expected[key]) {
            return `${expected.asset}: ${key} 不一致（期望 ${expected[key]}，实际 ${descriptor[key]}）`;
        }
    }
    if (!descriptor.entry || !zip.file(descriptor.entry)) {
        return `${expected.asset}: 缺少入口文件 ${descriptor.entry}`;
    }
    if (!descriptor.library || !zip.file(descriptor.library)) {
        return `${expected.asset}: 缺少库配置快照 ${descriptor.library}`;
    }
    const library = JSON.parse(await zip.file(descriptor.library).async('string'));
    if (library.profile !== expectedProfile || library.version !== expected.libraryVersion) {
        return `${expected.asset}: library.json 版本与声明不一致`;
    }
    return null;
};

const resolveTagCompanionFiles = ({assetsDirectory, targetTag, hasFlatLayout}) => {
    const tagDir = path.join(assetsDirectory, targetTag);
    const base = !hasFlatLayout && fs.existsSync(tagDir) && fs.statSync(tagDir).isDirectory() ?
        tagDir :
        assetsDirectory;
    return {
        base,
        sumsFile: path.join(base, 'SHA256SUMS.txt'),
        manifestFile: path.join(base, 'release-manifest.json')
    };
};

// 核对本地待上传资产目录：ZIP 内容、companion SHA256SUMS.txt 与 release-manifest.json 须完全自洽。
const verifyLocalAssets = async ({entries, assetsDirectory, tag, profile, identityHistory = null}, JSZip) => {
    const rootDir = plainPath(assetsDirectory);
    const errors = [];
    const warnings = [];
    const verified = [];
    const byTag = new Map();

    for (const item of entries) {
        if (!byTag.has(item.tag)) byTag.set(item.tag, []);
        byTag.get(item.tag).push(item);

        const nestedCandidate = path.join(rootDir, item.tag, item.asset);
        const flatCandidate = path.join(rootDir, item.asset);
        let filePath = null;
        let usedFlat = false;
        if (fs.existsSync(nestedCandidate)) {
            filePath = plainPath(rootDir, `${item.tag}/${item.asset}`);
        } else if (tag && fs.existsSync(flatCandidate)) {
            filePath = plainPath(rootDir, item.asset);
            usedFlat = true;
        }
        if (!filePath) {
            errors.push(`本地缺失发行包：${item.tag}/${item.asset}`);
            continue;
        }
        const bytes = fs.readFileSync(filePath);
        const sha256 = crypto.createHash('sha256').update(bytes).digest('hex');
        const zipError = await inspectZipRecord(bytes, item, profile, JSZip);
        if (zipError) {
            errors.push(zipError);
            continue;
        }
        // 比较解包后的完整身份与资产，不只核对当前 catalog 和伴随摘要内部自洽。
        if (identityHistory?.records.length) {
            try {
                const candidate = await readIdentityArchive(bytes, filePath, JSZip);
                errors.push(...compareIdentityRecord(candidate, identityHistory));
            } catch (error) {
                errors.push(`${item.asset}: 身份校验失败（${error.message}）`);
            }
        }
        verified.push({
            moduleId: item.moduleId,
            version: item.version,
            tag: item.tag,
            asset: item.asset,
            size: bytes.byteLength,
            sha256,
            usedFlat
        });
    }

    const verifiedByTagAsset = new Map(verified.map(record => [`${record.tag}/${record.asset}`, record]));
    for (const [targetTag, tagItems] of byTag.entries()) {
        const hasFlat = verified.some(record => record.tag === targetTag && record.usedFlat);
        const companion = resolveTagCompanionFiles({assetsDirectory: rootDir, targetTag, hasFlatLayout: hasFlat});

        if (fs.existsSync(companion.sumsFile)) {
            const sumsPath = plainPath(companion.sumsFile);
            let expectedSums = null;
            try {
                expectedSums = parseSha256Sums(fs.readFileSync(sumsPath, 'utf8'));
            } catch (error) {
                errors.push(`${targetTag}/SHA256SUMS.txt 解析失败：${error.message}`);
            }
            if (expectedSums) {
                for (const item of tagItems) {
                    const record = verifiedByTagAsset.get(`${targetTag}/${item.asset}`);
                    if (!record) continue;
                    const listed = expectedSums.get(item.asset);
                    if (!listed) errors.push(`${targetTag}/SHA256SUMS.txt 缺少条目：${item.asset}`);
                    else if (listed !== record.sha256) {
                        errors.push(`${targetTag}/SHA256SUMS.txt 校验和不匹配：${item.asset}`);
                    }
                }
            }
        } else {
            warnings.push(`${targetTag}: 未提供 SHA256SUMS.txt，仅完成 ZIP 结构校验`);
        }

        if (fs.existsSync(companion.manifestFile)) {
            const manifestPath = plainPath(companion.manifestFile);
            let manifest = null;
            try {
                manifest = JSON.parse(fs.readFileSync(manifestPath, 'utf8'));
            } catch (error) {
                errors.push(`${targetTag}/release-manifest.json 解析失败：${error.message}`);
            }
            if (manifest && (manifest.formatVersion !== 1 || manifest.profile !== profile || manifest.tag !== targetTag ||
                !Array.isArray(manifest.assets))) {
                errors.push(`${targetTag}/release-manifest.json 头字段或格式无效`);
            } else if (manifest) {
                const manifestMap = new Map(manifest.assets.map(entry => [entry.asset, entry]));
                for (const item of tagItems) {
                    const record = verifiedByTagAsset.get(`${targetTag}/${item.asset}`);
                    if (!record) continue;
                    const listed = manifestMap.get(item.asset);
                    if (!listed) {
                        errors.push(`${targetTag}/release-manifest.json 缺少条目：${item.asset}`);
                        continue;
                    }
                    if (listed.sha256 !== record.sha256 || listed.size !== record.size ||
                        listed.moduleId !== item.moduleId || listed.version !== item.version ||
                        listed.libraryVersion !== item.libraryVersion || listed.downloadUrl !== item.downloadUrl) {
                        errors.push(`${targetTag}/release-manifest.json 元数据与资产不一致：${item.asset}`);
                    }
                }
            }
        }
    }

    return {checked: entries.length, passed: verified.length, errors, warnings};
};

const fetchWithTimeout = async (fetchImpl, url, options, timeoutMs) => {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), timeoutMs);
    try {
        return await fetchImpl(url, {
            ...options,
            signal: controller.signal,
            redirect: 'follow',
            credentials: 'omit'
        });
    } finally {
        clearTimeout(timer);
    }
};

// 匿名核对远端 GitHub Release 下载直链可达性；启用 verifyChecksums 时拉取 SHA256SUMS.txt 并逐包比对摘要。
const checkRemoteAssets = async ({
    entries,
    verifyChecksums = false,
    concurrency = 6,
    timeoutMs = 15000,
    fetchImpl = globalThis.fetch
}) => {
    if (typeof fetchImpl !== 'function') {
        throw new Error('当前运行环境不支持 fetch，无法执行远端可达性校验');
    }
    const errors = [];
    const results = await runPool(entries, concurrency, async item => {
        try {
            let response = await fetchWithTimeout(fetchImpl, item.downloadUrl, {method: 'HEAD'}, timeoutMs);
            if (response.status === 405 || response.status === 501) {
                await response.body?.cancel?.().catch(() => {});
                response = await fetchWithTimeout(fetchImpl, item.downloadUrl, {
                    method: 'GET',
                    headers: {Range: 'bytes=0-0'}
                }, timeoutMs);
            }
            await response.body?.cancel?.().catch(() => {});
            const ok = response.status === 200 || response.status === 206;
            if (!ok) {
                const reason = `${item.tag}/${item.asset}: HTTP ${response.status}（${item.downloadUrl}）`;
                errors.push(reason);
                return {moduleId: item.moduleId, version: item.version, tag: item.tag, asset: item.asset, ok: false, status: response.status};
            }
            return {moduleId: item.moduleId, version: item.version, tag: item.tag, asset: item.asset, ok: true, status: response.status};
        } catch (error) {
            errors.push(`${item.tag}/${item.asset}: 请求失败（${error.message}）`);
            return {moduleId: item.moduleId, version: item.version, tag: item.tag, asset: item.asset, ok: false, error: error.message};
        }
    });

    if (verifyChecksums) {
        const tags = [...new Set(entries.map(item => item.tag))];
        const sumsByTag = new Map();
        for (const tagName of tags) {
            const sumsUrl = `${RELEASE_BASE_URL}${tagName}/SHA256SUMS.txt`;
            try {
                const response = await fetchWithTimeout(fetchImpl, sumsUrl, {method: 'GET'}, timeoutMs);
                if (!response.ok) {
                    errors.push(`${tagName}/SHA256SUMS.txt 无法下载：HTTP ${response.status}`);
                    continue;
                }
                const buffer = await response.arrayBuffer();
                if (buffer.byteLength > MAX_MANIFEST_BYTES) {
                    errors.push(`${tagName}/SHA256SUMS.txt 超过大小限制`);
                    continue;
                }
                sumsByTag.set(tagName, parseSha256Sums(new TextDecoder('utf-8', {fatal: true}).decode(buffer)));
            } catch (error) {
                errors.push(`${tagName}/SHA256SUMS.txt 拉取失败：${error.message}`);
            }
        }

        const reachableIds = new Set(results.filter(item => item.ok).map(item => `${item.tag}/${item.asset}`));
        await runPool(entries.filter(item => reachableIds.has(`${item.tag}/${item.asset}`)), concurrency, async item => {
            const sums = sumsByTag.get(item.tag);
            if (!sums) return;
            const expectedHash = sums.get(item.asset);
            if (!expectedHash) {
                errors.push(`${item.tag}/SHA256SUMS.txt 未登记：${item.asset}`);
                return;
            }
            try {
                const response = await fetchWithTimeout(fetchImpl, item.downloadUrl, {method: 'GET'}, timeoutMs);
                if (!response.ok) {
                    await response.body?.cancel?.().catch(() => {});
                    errors.push(`${item.tag}/${item.asset}: 校验下载失败 HTTP ${response.status}`);
                    return;
                }
                const declaredSize = response.headers?.get('content-length');
                if (declaredSize && Number(declaredSize) > MAX_PACKAGE_BYTES) {
                    await response.body?.cancel?.().catch(() => {});
                    errors.push(`${item.tag}/${item.asset}: 远端包声明体积超过 10 MiB 上限`);
                    return;
                }
                const bytes = new Uint8Array(await response.arrayBuffer());
                if (bytes.byteLength > MAX_PACKAGE_BYTES) {
                    errors.push(`${item.tag}/${item.asset}: 远端包体积超过 10 MiB 上限`);
                    return;
                }
                const actualHash = crypto.createHash('sha256').update(bytes).digest('hex');
                if (actualHash !== expectedHash) {
                    errors.push(`${item.tag}/${item.asset}: SHA-256 不一致（期望 ${expectedHash}，实际 ${actualHash}）`);
                }
            } catch (error) {
                errors.push(`${item.tag}/${item.asset}: 校验下载异常（${error.message}）`);
            }
        });
    }

    return {
        checked: entries.length,
        reachable: results.filter(item => item.ok).length,
        failed: results.filter(item => !item.ok).length,
        errors,
        results
    };
};

// 统一执行全库目录一致性、作者源码对齐度、本地归档与可选远端直链审计。
const auditReleaseCatalog = async ({
    root,
    tag = null,
    assetsDirectory = null,
    checkRemote = false,
    verifyChecksums = false,
    requireAligned = false,
    strictOrder = false,
    historyInputs = [],
    requireHistory = false,
    concurrency = 6,
    timeoutMs = 15000,
    fetchImpl = globalThis.fetch
}, JSZip) => {
    const library = JSON.parse(fs.readFileSync(plainPath(root, 'library.config.json'), 'utf8'));
    const catalog = JSON.parse(fs.readFileSync(plainPath(root, 'catalog.json'), 'utf8'));
    const productsDirectory = plainPath(root, 'products');
    validateNativeReleaseCatalog(catalog, {profile: library.profile, productsDirectory});
    const histories = readNativeProductCatalogs({profile: library.profile, productsDirectory});
    const allPackages = histories.flatMap(item => item.packages);

    const errors = [];
    const warnings = [];
    const orderIssues = [];

    for (const history of histories) {
        for (let index = 1; index < history.packages.length; index++) {
            const prev = history.packages[index - 1];
            const curr = history.packages[index];
            if (compareSemver(curr.version, prev.version) <= 0) {
                const detail = `${history.moduleId}: 版本序列非严格递增（${prev.version} -> ${curr.version}）`;
                orderIssues.push(detail);
                if (strictOrder) errors.push(detail);
                else warnings.push(detail);
            }
        }
    }

    const diff = computeReleaseDiff({root, profile: library.profile});
    const identityHistory = await loadIdentityHistory({historyInputs, requireHistory, profile: library.profile}, JSZip);
    errors.push(...identityHistory.errors, ...compareSourceIdentities({root, entries: diff.entries,
        profile: library.profile}, identityHistory));
    warnings.push(...identityHistory.warnings);
    const alignment = {
        aligned: [],
        unreleased: [],
        unregistered: [],
        regression: [],
        libraryMismatch: []
    };
    for (const entry of diff.entries) {
        if (entry.state === 'new') {
            alignment.unregistered.push(entry.moduleId);
            const msg = `${entry.moduleId}@${entry.version} 尚未登记到产品 catalog.json`;
            if (requireAligned) errors.push(msg);
            else warnings.push(msg);
        } else if (entry.state === 'updated') {
            alignment.unreleased.push(`${entry.moduleId}: 源码 ${entry.version} 领先目录 ${entry.previousVersion}`);
            const msg = `${entry.moduleId}: 作者版本 ${entry.version} 尚未追加发行记录（目录最新 ${entry.previousVersion}）`;
            if (requireAligned) errors.push(msg);
            else warnings.push(msg);
        } else if (entry.state === 'regression' || entry.state === 'conflict') {
            alignment.regression.push(`${entry.moduleId}: 源码 ${entry.version} vs 目录 ${entry.previousVersion}`);
            errors.push(`${entry.moduleId}: 检测到版本回退或历史冲突（源码 ${entry.version} vs 目录 ${entry.previousVersion}）`);
        } else {
            alignment.aligned.push(entry.moduleId);
            if (entry.previousLibraryVersion !== library.version) {
                const msg = `${entry.moduleId}@${entry.version}: 目录 libraryVersion=${entry.previousLibraryVersion} 与 library.config.json=${library.version} 不同步`;
                alignment.libraryMismatch.push(msg);
                if (requireAligned) errors.push(msg);
                else warnings.push(msg);
            }
        }
    }

    const targetPackages = tag ? allPackages.filter(item => item.tag === tag) : allPackages;
    if (!tag) errors.push(...compareHistoryIdentities(identityHistory));
    errors.push(...compareCatalogIdentities(targetPackages, library.profile, identityHistory));
    if (tag && !targetPackages.length) {
        errors.push(`目录中不存在 tag 为 ${tag} 的任何包记录`);
    }

    let localAssets = null;
    if (assetsDirectory && targetPackages.length) {
        localAssets = await verifyLocalAssets({
            entries: targetPackages,
            assetsDirectory,
            tag,
            profile: library.profile,
            identityHistory
        }, JSZip);
        errors.push(...localAssets.errors);
        warnings.push(...localAssets.warnings);
    }

    let remote = null;
    if (checkRemote && targetPackages.length) {
        remote = await checkRemoteAssets({
            entries: targetPackages,
            verifyChecksums,
            concurrency,
            timeoutMs,
            fetchImpl
        });
        errors.push(...remote.errors);
    }

    return {
        ok: errors.length === 0,
        profile: library.profile,
        libraryVersion: library.version,
        catalogStatus: catalog.status,
        totalProducts: histories.length,
        totalPackages: allPackages.length,
        checkedPackages: targetPackages.length,
        alignment: {
            ...diff.summary,
            alignedCount: alignment.aligned.length,
            unreleasedCount: alignment.unreleased.length,
            unregisteredCount: alignment.unregistered.length,
            regressionCount: alignment.regression.length,
            libraryMismatchCount: alignment.libraryMismatch.length,
            details: alignment
        },
        orderIssues,
        identityHistory: {...identityHistory.report,
            payloadChecked: Boolean(identityHistory.records.length && assetsDirectory && targetPackages.length)},
        localAssets,
        remote,
        warnings,
        errors: [...new Set(errors)]
    };
};

export {auditReleaseCatalog, checkRemoteAssets, verifyLocalAssets};
