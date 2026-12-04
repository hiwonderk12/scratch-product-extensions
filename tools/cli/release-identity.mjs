// 发行身份对照：直接读取已发行 ZIP、解包目录或共享快照内置资源，不以当前 catalog 代替历史证据。
import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import {plainPath} from './native-releases.mjs';
import {readLibrarySnapshot} from './native-package.mjs';

const MAX_ARCHIVE_BYTES = 10 * 1024 * 1024;
const MAX_CONTENT_BYTES = 30 * 1024 * 1024;
const canonical = value => JSON.stringify(value, (key, item) => item && typeof item === 'object' && !Array.isArray(item) ?
    Object.fromEntries(Object.keys(item).sort().map(name => [name, item[name]])) : item);
const digest = value => crypto.createHash('sha256').update(value).digest('hex');
const identity = descriptor => `${descriptor.profile}:${descriptor.moduleId}@${descriptor.version}`;
const safeRelative = name => typeof name === 'string' && name.length > 0 &&
    !name.includes('\\') && !name.includes(':') && !name.includes('\0') &&
    name.split('/').every(part => part && part !== '.' && part !== '..');

// JSON 比较忽略排版和键序，代码与资源逐字节比较；不将压缩方式变化误判为产品变化。
const createIdentityRecord = ({descriptor, library, payload, source}) => {
    if (descriptor?.format !== 'hiwonder-native-extension' ||
        !/^(robots|controllers|input|output|power|communication)\/[a-z0-9-]+$/.test(descriptor.moduleId) ||
        !/^\d+\.\d+\.\d+(?:-[0-9A-Za-z.-]+)?$/.test(descriptor.version) ||
        !/^[a-z0-9-]+$/.test(descriptor.profile) || !safeRelative(descriptor.entry) ||
        !safeRelative(descriptor.library) || descriptor.entry === descriptor.library ||
        descriptor.entry === 'extension.json' || descriptor.library === 'extension.json') {
        throw new Error(`${source}: 原生身份或文件引用无效`);
    }
    if (!library || library.formatVersion !== 1 || library.profile !== descriptor.profile ||
        library.version !== descriptor.libraryVersion || !library.ports || !library.products ||
        !payload[descriptor.entry] || (descriptor.icon && !payload[descriptor.icon])) {
        throw new Error(`${source}: 缺少入口/图标，或 library 快照与描述符不一致`);
    }
    return {descriptor, source, descriptorHash: digest(canonical(descriptor)),
        libraryHash: digest(canonical(library)), payloadHash: digest(canonical(payload))};
};

const identityFromFiles = ({descriptor, files}, source) => createIdentityRecord({descriptor, source,
    library: JSON.parse(Buffer.from(files[descriptor.library]).toString('utf8')),
    payload: Object.fromEntries(Object.entries(files).filter(([name]) =>
        name !== 'extension.json' && name !== descriptor.library).map(([name, bytes]) => [name, digest(bytes)]))});

// 只在内存解包，限制累计解压大小并拒绝越界文件名；历史证据从不写回或覆盖。
const readIdentityArchive = async (bytes, source, JSZip) => {
    if (bytes.byteLength > MAX_ARCHIVE_BYTES) throw new Error(`${source}: ZIP 超过 10 MiB`);
    const zip = await JSZip.loadAsync(bytes);
    const files = Object.create(null);
    let total = 0;
    for (const entry of Object.values(zip.files)) {
        if (entry.dir) continue;
        if (!safeRelative(entry.unsafeOriginalName || entry.name)) throw new Error(`${source}: ZIP 文件路径越界`);
        if (total + (entry._data?.uncompressedSize || 0) > MAX_CONTENT_BYTES) {
            throw new Error(`${source}: ZIP 解压内容超过 30 MiB`);
        }
        const content = await entry.async('nodebuffer');
        total += content.byteLength;
        if (total > MAX_CONTENT_BYTES) throw new Error(`${source}: ZIP 解压内容超过 30 MiB`);
        files[entry.name] = content;
    }
    const descriptor = JSON.parse(files['extension.json']?.toString('utf8') || 'null');
    if (!descriptor || !files[descriptor.library]) throw new Error(`${source}: 缺少 extension.json 或 library 快照`);
    return identityFromFiles({descriptor, files}, source);
};

// 普通解包包内读取 library；内置布局必须从显式输入根解析共享快照，不猜测客户端路径。
const readUnpackedIdentity = (directory, historyRoot) => {
    const descriptor = JSON.parse(fs.readFileSync(plainPath(directory, 'extension.json'), 'utf8'));
    if (!safeRelative(descriptor.library)) throw new Error(`${directory}: library 引用无效`);
    const localLibrary = path.join(directory, descriptor.library);
    const shared = !fs.existsSync(localLibrary);
    if (shared && !/^\d+\.\d+\.\d+(?:-[0-9A-Za-z.-]+)?$/.test(descriptor.libraryVersion)) {
        throw new Error(`${directory}: libraryVersion 无效`);
    }
    const libraryFile = shared ? plainPath(historyRoot, `libraries/${encodeURIComponent(descriptor.libraryVersion)}.json`) :
        plainPath(directory, descriptor.library);
    const payload = Object.create(null);
    let total = 0;
    const visit = relative => {
        for (const entry of fs.readdirSync(plainPath(directory, relative), {withFileTypes: true})) {
            const name = relative ? `${relative}/${entry.name}` : entry.name;
            const filename = plainPath(directory, name);
            if (entry.isDirectory()) visit(name);
            else if (entry.isFile() && name !== 'extension.json' && name !== descriptor.library &&
                !(shared && name === 'resources.js')) {
                total += fs.statSync(filename).size;
                if (total > MAX_CONTENT_BYTES) throw new Error(`${directory}: 解包内容超过 30 MiB`);
                payload[name] = digest(fs.readFileSync(filename));
            }
        }
    };
    visit('');
    return createIdentityRecord({descriptor, library: JSON.parse(fs.readFileSync(libraryFile, 'utf8')), payload,
        source: directory});
};

const readIdentityArchiveFile = async (filename, JSZip) => {
    if (!fs.statSync(filename).isFile() || fs.statSync(filename).size > MAX_ARCHIVE_BYTES) {
        throw new Error(`${filename}: 必须为不超过 10 MiB 的 ZIP 文件`);
    }
    const bytes = fs.readFileSync(filename);
    return {bytes, record: await readIdentityArchive(bytes, filename, JSZip)};
};

// 已发布清单必须连同其原始 ZIP 一起归档；摘要只能证明输入来源一致，不能替代完整快照。
const readIdentityManifest = async (filename, profile, JSZip) => {
    if (fs.statSync(filename).size > 2 * 1024 * 1024) throw new Error(`${filename}: manifest 超过 2 MiB`);
    const manifest = JSON.parse(fs.readFileSync(filename, 'utf8'));
    if (manifest?.formatVersion !== 1 || manifest.profile !== profile ||
        !Array.isArray(manifest.assets) || !manifest.assets.length) throw new Error(`${filename}: manifest 格式/profile/资产列表无效`);
    const records = [];
    const seen = new Set();
    for (const asset of manifest.assets) {
        if (!safeRelative(asset.asset) || asset.asset.includes('/') || !asset.asset.endsWith('.zip') ||
            !/^[a-fA-F0-9]{64}$/.test(asset.sha256) || !Number.isSafeInteger(asset.size) || asset.size <= 0 ||
            seen.has(asset.asset)) throw new Error(`${filename}: manifest 资产名/大小/摘要无效或重复`);
        seen.add(asset.asset);
        const zipFile = plainPath(path.dirname(filename), asset.asset);
        const {bytes, record} = await readIdentityArchiveFile(zipFile, JSZip);
        if (bytes.length !== asset.size || digest(bytes) !== asset.sha256.toLowerCase()) {
            throw new Error(`${filename}: ${asset.asset} 与 manifest 大小/SHA256 不一致`);
        }
        const expected = {...asset, profile, libraryVersion: asset.libraryVersion || manifest.libraryVersion};
        if (['profile', 'moduleId', 'version', 'libraryVersion'].some(key => record.descriptor[key] !== expected[key]) ||
            record.descriptor.libraryVersion !== manifest.libraryVersion) {
            throw new Error(`${filename}: ${asset.asset} 与 manifest 身份不一致`);
        }
        records.push(record);
    }
    return records;
};

// 每个显式输入都必须包含可读包；严格模式禁止将缺失基线误报为跨历史验证通过。
const loadIdentityHistory = async ({historyInputs = [], requireHistory = false, profile}, JSZip) => {
    const records = [];
    const errors = [];
    const warnings = [];
    const inputs = [];
    if (!Array.isArray(historyInputs)) throw new Error('历史输入 historyInputs 必须为路径数组');
    if (!historyInputs.length) {
        const message = '未提供跨发行/内置历史输入，未验证历史身份；正式发行请使用 --history PATH --require-history';
        if (requireHistory) errors.push(message);
        else warnings.push(message);
    }
    for (const input of historyInputs) {
        const start = records.length;
        try {
            if (typeof input !== 'string' || !input) throw new Error('路径不能为空');
            const filename = plainPath(input);
            inputs.push(filename);
            const seen = new Set();
            const remember = record => {
                if (!seen.has(record.source)) records.push(record);
                seen.add(record.source);
            };
            const visit = async (current, historyRoot) => {
                const stat = fs.statSync(current);
                if (stat.isFile()) {
                    if (current.toLowerCase().endsWith('.json')) {
                        for (const record of await readIdentityManifest(current, profile, JSZip)) remember(record);
                    } else if (current.toLowerCase().endsWith('.zip')) {
                        if (!seen.has(current)) remember((await readIdentityArchiveFile(current, JSZip)).record);
                    } else throw new Error(`${current}: 文件必须为 ZIP 或 release-manifest JSON`);
                } else if (stat.isDirectory()) {
                    if (fs.existsSync(path.join(current, 'extension.json'))) {
                        records.push(readUnpackedIdentity(current, historyRoot));
                        return;
                    }
                    const manifest = path.join(current, 'release-manifest.json');
                    if (fs.existsSync(manifest)) await visit(plainPath(manifest), historyRoot);
                    for (const entry of fs.readdirSync(current, {withFileTypes: true}).sort((a, b) => a.name.localeCompare(b.name))) {
                        const child = plainPath(current, entry.name);
                        if (entry.isDirectory() || (entry.isFile() && entry.name.toLowerCase().endsWith('.zip'))) {
                            await visit(child, historyRoot);
                        }
                    }
                } else throw new Error(`${current}: 必须为普通文件或目录`);
            };
            await visit(filename, filename);
            if (records.length === start) throw new Error('未找到 ZIP 或 extension.json 解包目录');
            for (const record of records.slice(start)) {
                if (record.descriptor.profile !== profile) throw new Error(`${record.source}: profile 不匹配，期望 ${profile}`);
            }
        } catch (error) {
            records.splice(start);
            errors.push(`历史输入 ${input}: ${error.message}`);
        }
    }
    const byIdentity = new Map();
    for (const record of records) {
        const key = identity(record.descriptor);
        if (!byIdentity.has(key)) byIdentity.set(key, []);
        byIdentity.get(key).push(record);
    }
    return {records, byIdentity, errors, warnings,
        report: {inputs, records: records.length, identities: byIdentity.size, required: requireHistory}};
};

const conflict = (descriptor, source, baseline, fields) =>
    `同版本身份冲突 ${descriptor.moduleId}@${descriptor.version}: ${fields.join('/')} 不一致（${source} vs ${baseline.source}）；请递增模块 patch，禁止覆盖历史资产`;

// 一个身份可以对应多份历史证据；必须全部一致，不能只挑选第一份或当前 catalog 对应的一份。
const compareIdentityRecord = (candidate, history) => {
    const errors = [];
    for (const baseline of history.byIdentity.get(identity(candidate.descriptor)) || []) {
        const fields = ['descriptor', 'library', 'payload'].filter(name => candidate[`${name}Hash`] !== baseline[`${name}Hash`]);
        if (fields.length) errors.push(conflict(candidate.descriptor, candidate.source, baseline, fields));
    }
    return errors;
};

// 无编译的前置检查覆盖所有作者模块，避免 --changed 将同版本快照变化当 unchanged 静默跳过。
const compareSourceIdentities = ({root, entries, profile}, history) => {
    const errors = [];
    if (!history.records.length) return errors;
    const library = readLibrarySnapshot(root);
    const libraryHash = digest(canonical(library));
    for (const entry of entries) {
        const descriptor = {profile, moduleId: entry.moduleId, version: entry.version};
        const baselines = history.byIdentity.get(identity(descriptor)) || [];
        if (!baselines.length) continue;
        const {source, legacySources, ...metadata} = JSON.parse(fs.readFileSync(
            plainPath(root, `products/${entry.moduleId}/metadata.json`), 'utf8'));
        const expected = {...metadata, ...descriptor, libraryVersion: library.version, library: 'library.json'};
        for (const baseline of baselines) {
            const fields = [];
            if (Object.keys(expected).some(key => canonical(expected[key]) !== canonical(baseline.descriptor[key]))) fields.push('descriptor');
            if (libraryHash !== baseline.libraryHash) fields.push('library');
            if (fields.length) errors.push(conflict(descriptor, '作者源码', baseline, fields));
        }
    }
    return errors;
};

// 即使目录遗漏了旧发行条目，已有 ZIP/内置证据中的同身份冲突仍参与目录审计。
const compareCatalogIdentities = (entries, profile, history) => {
    const errors = [];
    for (const entry of entries) {
        const descriptor = {...entry, profile};
        const baselines = history.byIdentity.get(identity(descriptor)) || [];
        for (const baseline of baselines) {
            if (entry.libraryVersion !== baseline.descriptor.libraryVersion) {
                errors.push(conflict(descriptor, 'catalog', baseline, ['libraryVersion']));
            }
        }
        if (baselines.length > 1) errors.push(...compareIdentityRecord(baselines[0], history));
    }
    return [...new Set(errors)];
};

// 不按 tag 限定时还要检查基线自身，防止当前 catalog 漏记已在历史目录中使用的版本。
const compareHistoryIdentities = history => [...history.byIdentity.values()].flatMap(records =>
    records.length > 1 ? compareIdentityRecord(records[0], history) : []);

export {loadIdentityHistory, compareSourceIdentities, compareCatalogIdentities, compareIdentityRecord,
    compareHistoryIdentities, identityFromFiles, readIdentityArchive};
