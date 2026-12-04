import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import {collectNativeModule, createNativeArchive} from './native-package.mjs';
import {RELEASE_BASE_URL, plainPath, readNativeProductCatalogs} from './native-releases.mjs';
import {loadIdentityHistory, compareSourceIdentities, compareIdentityRecord, identityFromFiles} from './release-identity.mjs';

const CATEGORIES = ['robots', 'controllers', 'input', 'output', 'power', 'communication'];
const SAFE_TAG = /^[a-zA-Z0-9][a-zA-Z0-9._-]*$/;
const MAX_PACKAGE_BYTES = 10 * 1024 * 1024;
const SEMVER = /^(\d+)\.(\d+)\.(\d+)(?:-([0-9A-Za-z.-]+))?$/;

const parseSemver = value => {
    const match = typeof value === 'string' ? value.match(SEMVER) : null;
    if (!match) throw new Error(`无效语义化版本号：${value}`);
    return {
        major: Number(match[1]),
        minor: Number(match[2]),
        patch: Number(match[3]),
        prerelease: match[4] ? match[4].split('.') : []
    };
};

// 按 SemVer 2.0.0 规则比较版本大小，用于判定递增、不变与版本回退。
const compareSemver = (left, right) => {
    const a = parseSemver(left);
    const b = parseSemver(right);
    for (const key of ['major', 'minor', 'patch']) {
        if (a[key] !== b[key]) return a[key] > b[key] ? 1 : -1;
    }
    if (!a.prerelease.length && !b.prerelease.length) return 0;
    if (!a.prerelease.length) return 1;
    if (!b.prerelease.length) return -1;
    const limit = Math.max(a.prerelease.length, b.prerelease.length);
    for (let index = 0; index < limit; index++) {
        const x = a.prerelease[index];
        const y = b.prerelease[index];
        if (x === undefined) return -1;
        if (y === undefined) return 1;
        if (x === y) continue;
        const xNum = /^\d+$/.test(x);
        const yNum = /^\d+$/.test(y);
        if (xNum && yNum) return Number(x) > Number(y) ? 1 : -1;
        if (xNum !== yNum) return xNum ? -1 : 1;
        return x > y ? 1 : -1;
    }
    return 0;
};

const scanNativeModules = productsDirectory => {
    plainPath(productsDirectory);
    const modules = [];
    for (const category of CATEGORIES) {
        const categoryDir = path.join(productsDirectory, category);
        if (!fs.existsSync(categoryDir)) continue;
        plainPath(productsDirectory, category);
        for (const entry of fs.readdirSync(categoryDir, {withFileTypes: true}).sort((a, b) => a.name.localeCompare(b.name))) {
            if (entry.isSymbolicLink()) throw new Error(`产品目录不允许符号链接：${category}/${entry.name}`);
            if (!entry.isDirectory()) continue;
            const metadataFile = plainPath(productsDirectory, `${category}/${entry.name}/metadata.json`);
            const metadata = JSON.parse(fs.readFileSync(metadataFile, 'utf8'));
            if (metadata.format !== 'hiwonder-native-extension') continue;
            modules.push({
                moduleId: `${category}/${entry.name}`,
                id: entry.name,
                metadata
            });
        }
    }
    return modules.sort((a, b) => a.moduleId.localeCompare(b.moduleId));
};

// 对照作者源码与产品 catalog.json 历史，识别新增、升级、未变更与回退冲突。
const computeReleaseDiff = ({root, profile} = {}) => {
    const library = JSON.parse(fs.readFileSync(plainPath(root, 'library.config.json'), 'utf8'));
    const effectiveProfile = profile || library.profile;
    if (effectiveProfile !== library.profile) {
        throw new Error(`渠道不匹配：期望 ${effectiveProfile}，实际 ${library.profile}`);
    }
    const productsDirectory = plainPath(root, 'products');
    const modules = scanNativeModules(productsDirectory);
    const histories = readNativeProductCatalogs({profile: effectiveProfile, productsDirectory});
    const historyByModule = new Map(histories.map(item => [item.moduleId, item]));
    const summary = {new: 0, updated: 0, unchanged: 0, regression: 0, conflict: 0};
    const entries = modules.map(({moduleId, id, metadata}) => {
        const history = historyByModule.get(moduleId);
        let latest = null;
        if (history?.packages.length) {
            latest = history.packages.reduce((best, candidate) =>
                (!best || compareSemver(candidate.version, best.version) >= 0 ? candidate : best), null);
        }
        let state;
        if (!latest) {
            state = 'new';
        } else if (metadata.version === latest.version) {
            state = 'unchanged';
        } else if (history.packages.some(item => item.version === metadata.version)) {
            state = 'conflict';
        } else {
            state = compareSemver(metadata.version, latest.version) > 0 ? 'updated' : 'regression';
        }
        summary[state] += 1;
        return {
            moduleId,
            id,
            version: metadata.version,
            libraryVersion: library.version,
            previousVersion: latest?.version || null,
            previousLibraryVersion: latest?.libraryVersion || null,
            latestTag: latest?.tag || null,
            catalogStatus: history?.status || null,
            state
        };
    });
    return {profile: effectiveProfile, libraryVersion: library.version, summary, entries};
};

// 生成兼容 GNU sha256sum 的校验清单文本（固定两空格分隔与 LF 换行）。
const formatSha256Sums = assets => [...assets]
    .sort((a, b) => a.asset.localeCompare(b.asset))
    .map(item => `${item.sha256}  ${item.asset}\n`)
    .join('');

const parseSha256Sums = text => {
    const map = new Map();
    const lines = String(text).split(/\r?\n/);
    for (let index = 0; index < lines.length; index++) {
        const raw = lines[index];
        if (!raw.trim()) continue;
        const match = raw.match(/^\s*([a-fA-F0-9]{64}) [ *]([^\r\n/\\]+)\s*$/);
        if (!match) {
            throw new Error(`SHA256SUMS.txt 第 ${index + 1} 行格式无效`);
        }
        const asset = match[2];
        const digest = match[1].toLowerCase();
        if (map.has(asset)) {
            throw new Error(`SHA256SUMS.txt 存在重复文件条目：${asset}`);
        }
        map.set(asset, digest);
    }
    return map;
};

const checkNearestExistingAncestor = targetDir => {
    let cursor = path.resolve(targetDir);
    while (!fs.existsSync(cursor)) {
        const parent = path.dirname(cursor);
        if (parent === cursor) break;
        cursor = parent;
    }
    plainPath(cursor);
};

// 批量构建待上传 ZIP 与校验清单，不改写 catalog.json，也不在编译失败时留下残缺输出。
const prepareReleaseAssets = async ({
    root,
    tag,
    outputDirectory,
    scope = 'changed',
    modules = null,
    dryRun = false,
    allowEmpty = false,
    historyInputs = [],
    requireHistory = false
}, ts, JSZip) => {
    if (typeof tag !== 'string' || !SAFE_TAG.test(tag)) {
        throw new Error(`无效 Release tag：${tag}`);
    }
    const diff = computeReleaseDiff({root});
    // 先对照真实历史快照，再选择 changed，防止漏记目录或 unchanged 状态绕过身份门禁。
    const history = await loadIdentityHistory({historyInputs, requireHistory, profile: diff.profile}, JSZip);
    const identityErrors = [...history.errors, ...compareSourceIdentities({root, entries: diff.entries,
        profile: diff.profile}, history)];
    if (identityErrors.length) throw new Error(identityErrors.join('\n'));
    let selected;
    if (Array.isArray(modules) && modules.length > 0) {
        const byId = new Map(diff.entries.map(item => [item.moduleId, item]));
        const seen = new Set();
        selected = [];
        for (const moduleId of modules) {
            if (!byId.has(moduleId)) throw new Error(`未找到原生模块：${moduleId}`);
            if (!seen.has(moduleId)) {
                seen.add(moduleId);
                selected.push(byId.get(moduleId));
            }
        }
    } else if (scope === 'all') {
        selected = diff.entries;
    } else if (scope === 'changed') {
        selected = diff.entries.filter(item => item.state === 'new' || item.state === 'updated');
    } else {
        throw new Error(`不支持的打包范围：${scope}（仅允许 changed 或 all）`);
    }

    const blocked = selected.filter(item => item.state === 'regression' || item.state === 'conflict');
    if (blocked.length) {
        throw new Error(`检测到版本回退或历史冲突，拒绝打包：${blocked.map(item => `${item.moduleId}@${item.version}`).join(', ')}`);
    }
    if (!selected.length && !allowEmpty) {
        throw new Error('当前没有待发布的新增或升级模块；如需全量重建当前基线包，请传入 --all');
    }

    const resolvedOutput = path.resolve(outputDirectory || path.join(root, 'dist', 'release-assets', tag));
    const assetNames = new Set();
    const planned = selected.map(entry => {
        const asset = `${entry.id}-${entry.version}.zip`;
        if (assetNames.has(asset)) throw new Error(`拟生成的 ZIP 文件名冲突：${asset}`);
        assetNames.add(asset);
        return {
            moduleId: entry.moduleId,
            version: entry.version,
            libraryVersion: diff.libraryVersion,
            previousVersion: entry.previousVersion,
            previousLibraryVersion: entry.previousLibraryVersion,
            state: entry.state,
            asset,
            downloadUrl: `${RELEASE_BASE_URL}${tag}/${asset}`
        };
    });

    const effectiveScope = Array.isArray(modules) && modules.length > 0 ? 'modules' : scope;
    if (dryRun) {
        return {
            dryRun: true,
            profile: diff.profile,
            libraryVersion: diff.libraryVersion,
            tag,
            scope: effectiveScope,
            outputDirectory: resolvedOutput,
            diff: diff.summary,
            identityHistory: {...history.report, payloadChecked: false},
            warnings: history.warnings,
            assets: planned
        };
    }

    if (fs.existsSync(resolvedOutput)) {
        throw new Error(`输出目录已存在，拒绝覆盖：${resolvedOutput}`);
    }
    checkNearestExistingAncestor(resolvedOutput);

    // 先在内存中全量编译并计算校验和，任何单包失败都不落盘半成品。
    const compiled = [];
    for (const planItem of planned) {
        const collected = collectNativeModule(root, planItem.moduleId, ts);
        const conflicts = compareIdentityRecord(identityFromFiles(collected, `待发行 ${planItem.moduleId}`), history);
        if (conflicts.length) throw new Error(conflicts.join('\n'));
        const bytes = await createNativeArchive(collected, JSZip);
        if (bytes.byteLength > MAX_PACKAGE_BYTES) {
            throw new Error(`模块包体积超过 10 MiB 上限：${planItem.asset}`);
        }
        const sha256 = crypto.createHash('sha256').update(bytes).digest('hex');
        compiled.push({
            meta: {
                moduleId: planItem.moduleId,
                version: planItem.version,
                libraryVersion: planItem.libraryVersion,
                previousVersion: planItem.previousVersion,
                state: planItem.state,
                asset: planItem.asset,
                size: bytes.byteLength,
                sha256,
                downloadUrl: planItem.downloadUrl
            },
            bytes
        });
    }

    fs.mkdirSync(resolvedOutput, {recursive: true});
    for (const {meta, bytes} of compiled) {
        fs.writeFileSync(path.join(resolvedOutput, meta.asset), bytes, {flag: 'wx'});
    }
    const assetsMeta = compiled.map(item => item.meta);
    const sha256Sums = formatSha256Sums(assetsMeta);
    const manifest = {
        formatVersion: 1,
        profile: diff.profile,
        tag,
        libraryVersion: diff.libraryVersion,
        generatedAt: new Date().toISOString(),
        assets: assetsMeta
    };
    fs.writeFileSync(path.join(resolvedOutput, 'SHA256SUMS.txt'), sha256Sums, {encoding: 'utf8', flag: 'wx'});
    fs.writeFileSync(path.join(resolvedOutput, 'release-manifest.json'),
        `${JSON.stringify(manifest, null, 2)}\n`, {encoding: 'utf8', flag: 'wx'});

    return {
        dryRun: false,
        profile: diff.profile,
        libraryVersion: diff.libraryVersion,
        tag,
        scope: effectiveScope,
        outputDirectory: resolvedOutput,
        diff: diff.summary,
        identityHistory: {...history.report, payloadChecked: Boolean(history.records.length && compiled.length)},
        warnings: history.warnings,
        assets: assetsMeta
    };
};

export {compareSemver, computeReleaseDiff, formatSha256Sums, parseSha256Sums, prepareReleaseAssets};
