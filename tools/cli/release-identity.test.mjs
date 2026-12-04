import assert from 'node:assert/strict';
import {execFileSync} from 'node:child_process';
import crypto from 'node:crypto';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import test from 'node:test';
import {fileURLToPath} from 'node:url';
import JSZip from 'jszip';
import ts from 'typescript';
import {collectNativeModule} from './native-package.mjs';
import {prepareReleaseAssets} from './release-prepare.mjs';
import {auditReleaseCatalog} from './release-audit.mjs';
import {loadIdentityHistory, compareIdentityRecord, identityFromFiles} from './release-identity.mjs';
import {createTemporaryDirectory} from '../test/temp-directory.mjs';

const root = fileURLToPath(new URL('../../', import.meta.url));
const moduleId = 'input/light-sensor';
const writeJson = (filename, value) => {
    fs.mkdirSync(path.dirname(filename), {recursive: true});
    fs.writeFileSync(filename, `${JSON.stringify(value, null, 2)}\n`);
};

// 作者源码、目录和历史输入相互隔离，测试 ZIP 只保存在自动清理的临时目录。
const fixture = t => {
    const tmp = createTemporaryDirectory(t, os.tmpdir(), 'wonderlab-release-identity-');
    const repo = path.join(tmp, 'repo');
    for (const directory of ['tools/sdk', 'library', `products/${moduleId}`]) {
        fs.cpSync(path.join(root, directory), path.join(repo, directory), {recursive: true});
    }
    const library = JSON.parse(fs.readFileSync(path.join(root, 'library.config.json'), 'utf8'));
    library.products = {aimech: 'library/boards/aimech.json'};
    writeJson(path.join(repo, 'library.config.json'), library);
    const metadataFile = path.join(repo, 'products', moduleId, 'metadata.json');
    const metadata = JSON.parse(fs.readFileSync(metadataFile, 'utf8'));
    metadata.version = '9.0.0';
    writeJson(metadataFile, metadata);
    const entry = {moduleId, version: metadata.version, libraryVersion: library.version,
        status: 'published', asset: 'light-sensor-9.0.0.zip', tag: 'v9',
        downloadUrl: 'https://github.com/hiwonderk12/scratch-product-extensions/releases/download/v9/light-sensor-9.0.0.zip'};
    writeJson(path.join(repo, 'products', moduleId, 'catalog.json'),
        {formatVersion: 2, profile: library.profile, moduleId, status: 'published', packages: [entry]});
    writeJson(path.join(repo, 'catalog.json'), {formatVersion: 3, profile: library.profile, status: 'published',
        products: [{moduleId, catalog: `products/${moduleId}/catalog.json`}]});
    const collected = collectNativeModule(repo, moduleId, ts);
    return {tmp, repo, metadata, metadataFile, collected, entry, outputDirectory: path.join(tmp, 'must-not-exist')};
};

const archive = async (filename, files) => {
    const zip = new JSZip();
    for (const [name, content] of Object.entries(files)) zip.file(name, content);
    fs.mkdirSync(path.dirname(filename), {recursive: true});
    fs.writeFileSync(filename, await zip.generateAsync({type: 'nodebuffer'}));
    return filename;
};

test('prepare --changed 即使 catalog 自洽且跳过 unchanged，也拒绝旧 ZIP 的同身份快照', async t => {
    const f = fixture(t);
    const descriptor = {...f.collected.descriptor, libraryVersion: '0.0.6'};
    const library = {...JSON.parse(f.collected.files['library.json']), version: '0.0.6'};
    const history = await archive(path.join(f.tmp, 'old', f.entry.asset), {...f.collected.files,
        'extension.json': JSON.stringify(descriptor), 'library.json': JSON.stringify(library)});
    await assert.rejects(() => prepareReleaseAssets({root: f.repo, tag: 'v10', dryRun: true, allowEmpty: true,
        outputDirectory: f.outputDirectory, historyInputs: [history], requireHistory: true}, ts, JSZip),
    /同版本身份冲突.*input\/light-sensor@9\.0\.0/);
    assert.equal(fs.existsSync(f.outputDirectory), false);
});

test('audit 可用内置共享快照识别同 libraryVersion 内容变化', async t => {
    const f = fixture(t);
    const history = path.join(f.tmp, 'builtin');
    const packageDir = path.join(history, moduleId);
    for (const [name, content] of Object.entries(f.collected.files)) {
        if (name === 'library.json') continue;
        fs.mkdirSync(path.dirname(path.join(packageDir, name)), {recursive: true});
        fs.writeFileSync(path.join(packageDir, name), content);
    }
    const library = JSON.parse(f.collected.files['library.json']);
    library.ports.identityTest = 'old';
    writeJson(path.join(history, 'libraries', `${library.version}.json`), library);
    fs.writeFileSync(path.join(packageDir, 'resources.js'), '// 生成的资源索引不是包资产\n');
    const report = await auditReleaseCatalog({root: f.repo, historyInputs: [history], requireHistory: true}, JSZip);
    assert.equal(report.ok, false);
    assert.match(report.errors.join('\n'), /同版本身份冲突.*library/);
});

test('audit 比对 ZIP 代码及资源，接受 JSON 键序差异而非只比较版本或 ZIP 摘要', async t => {
    const f = fixture(t);
    const history = await archive(path.join(f.tmp, 'old.zip'), f.collected.files);
    const assetsDirectory = path.join(f.tmp, 'assets');
    const files = {...f.collected.files};
    const descriptor = JSON.parse(files['extension.json']);
    files['extension.json'] = JSON.stringify(Object.fromEntries(Object.entries(descriptor).reverse()));
    await archive(path.join(assetsDirectory, 'v9', f.entry.asset), files);
    const options = {root: f.repo, tag: 'v9', assetsDirectory, historyInputs: [history], requireHistory: true};
    const valid = await auditReleaseCatalog(options, JSZip);
    assert.equal(valid.ok, true, valid.errors.join('\n'));
    assert.equal(valid.identityHistory.records, 1);
    files[descriptor.entry] += '\n// changed payload\n';
    await archive(path.join(assetsDirectory, 'v9', f.entry.asset), files);
    const invalid = await auditReleaseCatalog(options, JSZip);
    assert.equal(invalid.ok, false);
    assert.match(invalid.errors.join('\n'), /同版本身份冲突.*payload/);
});

test('新 patch 可以跨越已有历史冲突，但审计旧身份仍须报告冲突', async t => {
    const f = fixture(t);
    const oldFiles = {...f.collected.files};
    const library = JSON.parse(oldFiles['library.json']);
    library.ports.identityTest = 'older';
    oldFiles['library.json'] = JSON.stringify(library);
    const history = path.join(f.tmp, 'history');
    await archive(path.join(history, 'v8', f.entry.asset), oldFiles);
    await archive(path.join(history, 'v9', f.entry.asset), f.collected.files);
    const oldAudit = await auditReleaseCatalog({root: f.repo, historyInputs: [history]}, JSZip);
    assert.equal(oldAudit.ok, false);
    f.metadata.version = '9.0.1';
    writeJson(f.metadataFile, f.metadata);
    const report = await prepareReleaseAssets({root: f.repo, tag: 'v10', dryRun: true,
        historyInputs: [history], requireHistory: true, outputDirectory: f.outputDirectory}, ts, JSZip);
    assert.equal(report.assets[0].version, '9.0.1');
    assert.equal(report.identityHistory.records, 2);
    assert.equal(fs.existsSync(f.outputDirectory), false);
});

test('prepare 输出前拒绝同身份代码变化，不留下发行目录', async t => {
    const f = fixture(t);
    const files = {...f.collected.files, [f.collected.descriptor.entry]: '// old implementation\n'};
    const history = await archive(path.join(f.tmp, 'old.zip'), files);
    await assert.rejects(() => prepareReleaseAssets({root: f.repo, tag: 'v10', scope: 'all',
        historyInputs: [history], outputDirectory: f.outputDirectory}, ts, JSZip), /同版本身份冲突.*payload/);
    assert.equal(fs.existsSync(f.outputDirectory), false);
});

test('严格门禁拒绝未提供、空目录、缺失路径及损坏快照，默认模式报告未验证', async t => {
    const f = fixture(t);
    const empty = path.join(f.tmp, 'empty');
    fs.mkdirSync(empty);
    for (const historyInputs of [[], [empty], [path.join(f.tmp, 'missing')]]) {
        await assert.rejects(() => prepareReleaseAssets({root: f.repo, tag: 'v10', dryRun: true, allowEmpty: true,
            historyInputs, requireHistory: true}, ts, JSZip), /历史输入/);
        const audit = await auditReleaseCatalog({root: f.repo, historyInputs, requireHistory: true}, JSZip);
        assert.equal(audit.ok, false);
        assert.match(audit.errors.join('\n'), /历史输入/);
    }
    const broken = await archive(path.join(f.tmp, 'broken.zip'), {...f.collected.files, 'library.json': '{broken'});
    const audit = await auditReleaseCatalog({root: f.repo, historyInputs: [broken]}, JSZip);
    assert.equal(audit.ok, false);
    assert.match(audit.errors.join('\n'), /历史输入/);
    const unverified = await auditReleaseCatalog({root: f.repo}, JSZip);
    assert.equal(unverified.identityHistory.records, 0);
    assert.match(unverified.warnings.join('\n'), /未提供.*历史输入/);
});

test('公开 CLI prepare/audit 接受可重复历史输入，缺失历史以非零状态退出', () => {
    const cli = path.join(root, 'tools/cli/index.mjs');
    const missing = path.join(root, 'does-not-exist-release-identity');
    for (const command of [['prepare', '--tag', 'identity-test', '--changed', '--dry-run'], ['audit', '--json']]) {
        let result;
        try {
            execFileSync(process.execPath, [cli, 'release', ...command, '--history', missing,
                '--history', missing, '--require-history'], {cwd: root, encoding: 'utf8', stdio: 'pipe'});
        } catch (error) {
            result = error;
        }
        assert.ok(result, '缺失历史应以非零状态退出');
        assert.match(`${result.stdout}\n${result.stderr}`, /历史输入/);
        assert.doesNotMatch(`${result.stdout}\n${result.stderr}`, /未知参数/);
    }
});

test('支持表变更使用新完整快照，全部当前模块版本高于已发布身份且不提前登记发行', () => {
    const modules = JSON.parse(fs.readFileSync(path.join(root, 'library/modules.json'))).modules;
    assert.equal(JSON.parse(fs.readFileSync(path.join(root, 'library.config.json'))).version, '0.0.8');
    const compare = (left, right) => {
        const a = left.split('.').map(Number), b = right.split('.').map(Number);
        return a[0] - b[0] || a[1] - b[1] || a[2] - b[2];
    };
    for (const {moduleId: id} of modules.filter(item => item.sourceState === 'native-source')) {
        const {version} = JSON.parse(fs.readFileSync(path.join(root, 'products', id, 'metadata.json')));
        const catalog = JSON.parse(fs.readFileSync(path.join(root, 'products', id, 'catalog.json')));
        assert.ok(catalog.packages.every(item => compare(version, item.version) > 0), id);
        assert.equal(catalog.packages.some(item => item.version === version), false, `${id}: 未上传不得登记发行`);
    }
});

test('旧 catalog 漏记已发行版本时，prepare 不得将同身份的新快照当作新增升级', async t => {
    const f = fixture(t);
    const catalogFile = path.join(f.repo, 'products', moduleId, 'catalog.json');
    const catalog = JSON.parse(fs.readFileSync(catalogFile, 'utf8'));
    const entry = catalog.packages[0];
    entry.version = '8.0.0';
    entry.asset = 'light-sensor-8.0.0.zip';
    entry.downloadUrl = entry.downloadUrl.replace('9.0.0', '8.0.0');
    writeJson(catalogFile, catalog);
    const library = {...JSON.parse(f.collected.files['library.json']), version: '0.0.6'};
    const history = await archive(path.join(f.tmp, 'previous-release', 'unregistered-9.0.0.zip'), {
        ...f.collected.files, 'extension.json': JSON.stringify({...f.collected.descriptor, libraryVersion: '0.0.6'}),
        'library.json': JSON.stringify(library)
    });
    await assert.rejects(() => prepareReleaseAssets({root: f.repo, tag: 'v10', dryRun: true,
        historyInputs: [path.dirname(history)], requireHistory: true}, ts, JSZip), /同版本身份冲突/);
});

test('内置共享布局与完整 ZIP 的相同身份可互证，资源索引不作为发行资产', async t => {
    const f = fixture(t);
    const builtin = path.join(f.tmp, 'builtin');
    const packageDir = path.join(builtin, moduleId);
    for (const [name, content] of Object.entries(f.collected.files)) {
        if (name === 'library.json') continue;
        fs.mkdirSync(path.dirname(path.join(packageDir, name)), {recursive: true});
        fs.writeFileSync(path.join(packageDir, name), content);
    }
    writeJson(path.join(builtin, 'libraries', `${f.collected.descriptor.libraryVersion}.json`),
        JSON.parse(f.collected.files['library.json']));
    fs.writeFileSync(path.join(packageDir, 'resources.js'), '// generated resource map');
    const zip = await archive(path.join(f.tmp, 'previous.zip'), f.collected.files);
    const history = await loadIdentityHistory({profile: 'wonderlab', historyInputs: [builtin, zip], requireHistory: true}, JSZip);
    assert.deepEqual(history.errors, []);
    assert.equal(history.records.length, 2);
    assert.deepEqual(compareIdentityRecord(identityFromFiles(f.collected, 'candidate'), history), []);
});

test('历史输入拒绝越界 ZIP、错误 profile 和缺失共享快照，局部失败不得静默跳过', async t => {
    const f = fixture(t);
    const cases = [
        {...f.collected.files, '../escaped.txt': 'unsafe'},
        {...f.collected.files, 'extension.json': JSON.stringify({...f.collected.descriptor, profile: 'other'}),
            'library.json': JSON.stringify({...JSON.parse(f.collected.files['library.json']), profile: 'other'})}
    ];
    for (let index = 0; index < cases.length; index++) {
        const filename = await archive(path.join(f.tmp, `invalid-${index}.zip`), cases[index]);
        const history = await loadIdentityHistory({profile: 'wonderlab', historyInputs: [filename]}, JSZip);
        assert.equal(history.errors.length, 1);
        assert.equal(history.records.length, 0);
    }
    const unpacked = path.join(f.tmp, 'missing-library');
    writeJson(path.join(unpacked, 'extension.json'), f.collected.descriptor);
    const valid = await archive(path.join(f.tmp, 'valid.zip'), f.collected.files);
    const mixed = await loadIdentityHistory({profile: 'wonderlab', historyInputs: [valid, unpacked]}, JSZip);
    assert.equal(mixed.records.length, 1);
    assert.equal(mixed.errors.length, 1);
});

test('全历史 audit 必须发现当前 catalog 未登记的旧版本之间的身份冲突', async t => {
    const f = fixture(t);
    const descriptor = {...f.collected.descriptor, version: '8.0.0'};
    const files = {...f.collected.files, 'extension.json': JSON.stringify(descriptor)};
    const history = path.join(f.tmp, 'history');
    await archive(path.join(history, 'v8', 'light-sensor-8.0.0.zip'), files);
    await archive(path.join(history, 'v8-reused', 'light-sensor-8.0.0.zip'), {
        ...files, [descriptor.entry]: '// reused identity'
    });
    const report = await auditReleaseCatalog({root: f.repo, historyInputs: [history], requireHistory: true}, JSZip);
    assert.equal(report.ok, false);
    assert.match(report.errors.join('\n'), /同版本身份冲突.*8\.0\.0.*payload/);
    const scoped = await auditReleaseCatalog({root: f.repo, tag: 'v9', historyInputs: [history]}, JSZip);
    assert.equal(scoped.ok, true, scoped.errors.join('\n'));
});

test('已发布 manifest 历史输入校验引用 ZIP 的 SHA/大小/身份，缺 ZIP 不得只凭清单通过', async t => {
    const f = fixture(t);
    const releaseDir = path.join(f.tmp, 'published');
    const filename = await archive(path.join(releaseDir, f.entry.asset), f.collected.files);
    const bytes = fs.readFileSync(filename);
    const manifestFile = path.join(releaseDir, 'release-manifest.json');
    const asset = {moduleId, version: f.entry.version, libraryVersion: f.entry.libraryVersion,
        asset: f.entry.asset, size: bytes.length, sha256: crypto.createHash('sha256').update(bytes).digest('hex')};
    const manifest = {formatVersion: 1, profile: 'wonderlab', tag: 'v9', libraryVersion: f.entry.libraryVersion, assets: [asset]};
    writeJson(manifestFile, manifest);
    const options = {profile: 'wonderlab', historyInputs: [manifestFile], requireHistory: true};
    const valid = await loadIdentityHistory(options, JSZip);
    assert.deepEqual(valid.errors, []);
    assert.equal(valid.records.length, 1);
    const directoryInput = await loadIdentityHistory({...options, historyInputs: [releaseDir]}, JSZip);
    assert.equal(directoryInput.records.length, 1, '目录中的 manifest 和 ZIP 不重复计数');
    for (const changed of [{sha256: '0'.repeat(64)}, {size: bytes.length + 1}, {version: '8.0.0'},
        {asset: 'missing.zip'}, {asset: '../outside.zip'}]) {
        writeJson(manifestFile, {...manifest, assets: [{...asset, ...changed}]});
        const invalid = await loadIdentityHistory(options, JSZip);
        assert.equal(invalid.records.length, 0);
        assert.equal(invalid.errors.length, 1);
        const invalidDirectory = await loadIdentityHistory({...options, historyInputs: [releaseDir]}, JSZip);
        assert.equal(invalidDirectory.errors.length, 1, '坏 manifest 不得回退为只扫描 ZIP');
    }
});
