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
import {auditReleaseCatalog} from './release-audit.mjs';
import {compareSemver, computeReleaseDiff, formatSha256Sums, parseSha256Sums, prepareReleaseAssets} from './release-prepare.mjs';
import {createTemporaryDirectory} from '../test/temp-directory.mjs';

const root = fileURLToPath(new URL('../../', import.meta.url));
const cliPath = fileURLToPath(new URL('./index.mjs', import.meta.url));

const copyRepoSubset = targetRoot => {
    for (const directory of ['tools/sdk', 'library', 'products/robots/aimech', 'products/input/light-sensor']) {
        fs.cpSync(path.join(root, directory), path.join(targetRoot, directory), {recursive: true});
    }
    const libConfig = JSON.parse(fs.readFileSync(path.join(root, 'library.config.json'), 'utf8'));
    libConfig.products = {aimech: 'library/boards/aimech.json'};
    fs.writeFileSync(path.join(targetRoot, 'library.config.json'), JSON.stringify(libConfig, null, 2) + '\n');
    const rootCatalog = {
        formatVersion: 3,
        profile: 'wonderlab',
        status: 'published',
        products: [
            {moduleId: 'input/light-sensor', catalog: 'products/input/light-sensor/catalog.json'},
            {moduleId: 'robots/aimech', catalog: 'products/robots/aimech/catalog.json'}
        ]
    };
    fs.writeFileSync(path.join(targetRoot, 'catalog.json'), JSON.stringify(rootCatalog, null, 2) + '\n');
};

test('compareSemver 与 SHA256SUMS 解析/格式化满足契约', () => {
    assert.equal(compareSemver('0.0.10', '0.0.2'), 1);
    assert.equal(compareSemver('1.0.0', '1.0.0-rc.1'), 1);
    assert.equal(compareSemver('1.0.0-beta.2', '1.0.0-beta.1'), 1);
    assert.equal(compareSemver('0.1.0', '0.1.0'), 0);

    const text = formatSha256Sums([
        {asset: 'b.zip', sha256: 'b'.repeat(64)},
        {asset: 'a.zip', sha256: 'a'.repeat(64)}
    ]);
    assert.equal(text, `${'a'.repeat(64)}  a.zip\n${'b'.repeat(64)}  b.zip\n`);
    const parsed = parseSha256Sums(text);
    assert.equal(parsed.get('a.zip'), 'a'.repeat(64));
    assert.equal(parsed.get('b.zip'), 'b'.repeat(64));
    assert.throws(() => parseSha256Sums('badline\n'), /格式无效/);
    assert.throws(() => parseSha256Sums(`${'a'.repeat(64)}  ../escape.zip\n`), /格式无效/);
});

test('release prepare 区分 new/updated/unchanged、阻止回退并生成完整 ZIP 与校验清单', async t => {
    const tmp = createTemporaryDirectory(t, os.tmpdir(), 'wonderlab-release-prepare-');
    const repo = path.join(tmp, 'repo');
    copyRepoSubset(repo);

    // 模拟 light-sensor 源码升至 9.0.0，aimech 保持与 catalog 最新已发布版本一致，并新加无 catalog 的新模块。
    const aimechCatalog = JSON.parse(fs.readFileSync(path.join(repo, 'products/robots/aimech/catalog.json'), 'utf8'));
    const aimechMetaFile = path.join(repo, 'products/robots/aimech/metadata.json');
    const aimechMeta = JSON.parse(fs.readFileSync(aimechMetaFile, 'utf8'));
    aimechMeta.version = aimechCatalog.packages[aimechCatalog.packages.length - 1].version;
    fs.writeFileSync(aimechMetaFile, JSON.stringify(aimechMeta, null, 2) + '\n');

    const lightMetaFile = path.join(repo, 'products/input/light-sensor/metadata.json');
    const lightMeta = JSON.parse(fs.readFileSync(lightMetaFile, 'utf8'));
    lightMeta.version = '9.0.0';
    fs.writeFileSync(lightMetaFile, JSON.stringify(lightMeta, null, 2) + '\n');

    fs.cpSync(path.join(repo, 'products/input/light-sensor'), path.join(repo, 'products/input/new-sensor'), {recursive: true});
    fs.rmSync(path.join(repo, 'products/input/new-sensor/catalog.json'));
    const newMetaFile = path.join(repo, 'products/input/new-sensor/metadata.json');
    const newMeta = JSON.parse(fs.readFileSync(newMetaFile, 'utf8'));
    newMeta.id = 'new-sensor';
    newMeta.version = '0.0.1';
    fs.writeFileSync(newMetaFile, JSON.stringify(newMeta, null, 2) + '\n');

    const diff = computeReleaseDiff({root: repo});
    assert.deepEqual(diff.summary, {new: 1, updated: 1, unchanged: 1, regression: 0, conflict: 0});

    const outputDir = path.join(tmp, 'out', 'v9');
    const dry = await prepareReleaseAssets({
        root: repo,
        tag: 'wonderlab-library-v9.0.0',
        outputDirectory: outputDir,
        scope: 'changed',
        dryRun: true
    }, ts, JSZip);
    assert.equal(dry.dryRun, true);
    assert.equal(dry.assets.length, 2);
    assert.equal(fs.existsSync(outputDir), false);

    const built = await prepareReleaseAssets({
        root: repo,
        tag: 'wonderlab-library-v9.0.0',
        outputDirectory: outputDir,
        scope: 'changed'
    }, ts, JSZip);
    assert.equal(built.assets.length, 2);
    assert.equal(fs.existsSync(path.join(outputDir, 'light-sensor-9.0.0.zip')), true);
    assert.equal(fs.existsSync(path.join(outputDir, 'new-sensor-0.0.1.zip')), true);

    const sums = parseSha256Sums(fs.readFileSync(path.join(outputDir, 'SHA256SUMS.txt'), 'utf8'));
    const manifest = JSON.parse(fs.readFileSync(path.join(outputDir, 'release-manifest.json'), 'utf8'));
    assert.equal(manifest.formatVersion, 1);
    assert.equal(manifest.tag, 'wonderlab-library-v9.0.0');
    assert.equal(manifest.assets.length, 2);
    for (const item of built.assets) {
        const bytes = fs.readFileSync(path.join(outputDir, item.asset));
        const actualSha = crypto.createHash('sha256').update(bytes).digest('hex');
        assert.equal(sums.get(item.asset), actualSha);
        assert.equal(item.sha256, actualSha);
        assert.equal(item.size, bytes.byteLength);
    }

    // 禁止覆盖已存在输出目录，并在版本号低于历史时拒绝打包。
    await assert.rejects(() => prepareReleaseAssets({
        root: repo,
        tag: 'wonderlab-library-v9.0.0',
        outputDirectory: outputDir,
        scope: 'changed'
    }, ts, JSZip), /输出目录已存在/);

    lightMeta.version = '0.0.1';
    fs.writeFileSync(lightMetaFile, JSON.stringify(lightMeta, null, 2) + '\n');
    await assert.rejects(() => prepareReleaseAssets({
        root: repo,
        tag: 'wonderlab-library-v9.0.1',
        outputDirectory: path.join(tmp, 'out', 'v9-regression'),
        modules: ['input/light-sensor']
    }, ts, JSZip), /回退|冲突/);
});

test('release audit 通过当前真实全库离线结构审计', async () => {
    const report = await auditReleaseCatalog({root}, JSZip);
    assert.equal(report.ok, true);
    assert.equal(report.totalProducts >= 50, true);
    assert.equal(report.alignment.regressionCount, 0);

    const cliJson = JSON.parse(execFileSync(process.execPath, [cliPath, 'release', 'audit', '--json'], {
        cwd: root,
        encoding: 'utf8'
    }));
    assert.equal(cliJson.ok, true);
});

test('release audit 检测本地资产缺失、SHA256SUMS/manifest 篡改以及远端 200/405->206/404/校验和异常', async t => {
    const tmp = createTemporaryDirectory(t, os.tmpdir(), 'wonderlab-release-audit-');
    const repo = path.join(tmp, 'repo');
    copyRepoSubset(repo);

    // 把目录收口为单版本并使临时副本 metadata 与之对齐，再基于此准备本地资产目录测试。
    const lightCatalogFile = path.join(repo, 'products/input/light-sensor/catalog.json');
    const lightCatalog = JSON.parse(fs.readFileSync(lightCatalogFile, 'utf8'));
    const latestLight = lightCatalog.packages.at(-1);
    lightCatalog.packages = [latestLight];
    fs.writeFileSync(lightCatalogFile, JSON.stringify(lightCatalog, null, 2) + '\n');
    const lightMetaFile = path.join(repo, 'products/input/light-sensor/metadata.json');
    const lightMeta = JSON.parse(fs.readFileSync(lightMetaFile, 'utf8'));
    lightMeta.version = latestLight.version;
    fs.writeFileSync(lightMetaFile, JSON.stringify(lightMeta, null, 2) + '\n');

    const aimechCatalogFile = path.join(repo, 'products/robots/aimech/catalog.json');
    const aimechCatalog = JSON.parse(fs.readFileSync(aimechCatalogFile, 'utf8'));
    const latestAimech = aimechCatalog.packages.at(-1);
    aimechCatalog.packages = [latestAimech];
    fs.writeFileSync(aimechCatalogFile, JSON.stringify(aimechCatalog, null, 2) + '\n');
    const aimechMetaFile = path.join(repo, 'products/robots/aimech/metadata.json');
    const aimechMeta = JSON.parse(fs.readFileSync(aimechMetaFile, 'utf8'));
    aimechMeta.version = latestAimech.version;
    fs.writeFileSync(aimechMetaFile, JSON.stringify(aimechMeta, null, 2) + '\n');

    const targetTag = latestLight.tag;
    assert.equal(latestAimech.tag, targetTag);
    const repoLibConfigFile = path.join(repo, 'library.config.json');
    const repoLibConfig = JSON.parse(fs.readFileSync(repoLibConfigFile, 'utf8'));
    repoLibConfig.version = latestLight.libraryVersion;
    fs.writeFileSync(repoLibConfigFile, JSON.stringify(repoLibConfig, null, 2) + '\n');

    const assetsRoot = path.join(tmp, 'release-assets');
    const tagDir = path.join(assetsRoot, targetTag);
    await prepareReleaseAssets({
        root: repo,
        tag: targetTag,
        outputDirectory: tagDir,
        scope: 'all'
    }, ts, JSZip);

    // 1. 本地全量 + manifest + SHA256SUMS 通过，远端 mock 含 HEAD 200 与 HEAD 405 -> GET Range 206 兜底。
    const zipBytesMap = new Map([
        [latestLight.downloadUrl, fs.readFileSync(path.join(tagDir, latestLight.asset))],
        [latestAimech.downloadUrl, fs.readFileSync(path.join(tagDir, aimechCatalog.packages[0].asset))],
        [`https://github.com/hiwonderk12/scratch-product-extensions/releases/download/${targetTag}/SHA256SUMS.txt`,
            fs.readFileSync(path.join(tagDir, 'SHA256SUMS.txt'))]
    ]);
    const okFetch = async (url, init = {}) => {
        if (init.method === 'HEAD') {
            if (url === latestAimech.downloadUrl) {
                return {ok: false, status: 405, body: {cancel: async () => {}}};
            }
            return {ok: true, status: 200, body: {cancel: async () => {}}};
        }
        const bytes = zipBytesMap.get(url);
        if (!bytes) return {ok: false, status: 404, body: {cancel: async () => {}}};
        if (init.headers?.Range) {
            return {ok: true, status: 206, arrayBuffer: async () => bytes.slice(0, 1).buffer, body: {cancel: async () => {}}};
        }
        return {ok: true, status: 200, arrayBuffer: async () => bytes.buffer.slice(bytes.byteOffset, bytes.byteOffset + bytes.byteLength)};
    };
    const passReport = await auditReleaseCatalog({
        root: repo,
        tag: targetTag,
        assetsDirectory: assetsRoot,
        checkRemote: true,
        verifyChecksums: true,
        requireAligned: true,
        strictOrder: true,
        fetchImpl: okFetch
    }, JSZip);
    assert.equal(passReport.ok, true);
    assert.equal(passReport.localAssets.passed, 2);
    assert.equal(passReport.remote.reachable, 2);

    // 2. 篡改 SHA256SUMS.txt 会被本地和远端同时检出。
    const sumsFile = path.join(tagDir, 'SHA256SUMS.txt');
    const originalSums = fs.readFileSync(sumsFile, 'utf8');
    const tamperedSums = originalSums.replace(/[0-9a-f]{64}/, 'f'.repeat(64));
    fs.writeFileSync(sumsFile, tamperedSums, 'utf8');
    zipBytesMap.set(
        `https://github.com/hiwonderk12/scratch-product-extensions/releases/download/${targetTag}/SHA256SUMS.txt`,
        Buffer.from(tamperedSums, 'utf8')
    );
    const badSumsReport = await auditReleaseCatalog({
        root: repo,
        tag: targetTag,
        assetsDirectory: assetsRoot,
        checkRemote: true,
        verifyChecksums: true,
        fetchImpl: okFetch
    }, JSZip);
    assert.equal(badSumsReport.ok, false);
    assert.equal(badSumsReport.errors.some(msg => msg.includes('SHA256SUMS.txt')), true);

    // 3. 破坏 SHA256SUMS 语法、release-manifest.json JSON 与替换错误版本 ZIP 均应返回结构化 errors 而非抛未捕获异常。
    fs.writeFileSync(sumsFile, 'corrupt-line\n', 'utf8');
    const brokenSumsReport = await auditReleaseCatalog({
        root: repo,
        tag: targetTag,
        assetsDirectory: assetsRoot
    }, JSZip);
    assert.equal(brokenSumsReport.ok, false);
    assert.equal(brokenSumsReport.errors.some(msg => msg.includes('SHA256SUMS.txt 解析失败')), true);

    fs.writeFileSync(sumsFile, originalSums, 'utf8');
    const manifestFile = path.join(tagDir, 'release-manifest.json');
    const originalManifestText = fs.readFileSync(manifestFile, 'utf8');
    fs.writeFileSync(manifestFile, '{not-json', 'utf8');
    const brokenManifestReport = await auditReleaseCatalog({
        root: repo,
        tag: targetTag,
        assetsDirectory: assetsRoot
    }, JSZip);
    assert.equal(brokenManifestReport.ok, false);
    assert.equal(brokenManifestReport.errors.some(msg => msg.includes('release-manifest.json 解析失败')), true);

    const tamperedManifest = JSON.parse(originalManifestText);
    tamperedManifest.assets[0].sha256 = 'e'.repeat(64);
    fs.writeFileSync(manifestFile, JSON.stringify(tamperedManifest, null, 2) + '\n', 'utf8');
    const badManifestReport = await auditReleaseCatalog({
        root: repo,
        tag: targetTag,
        assetsDirectory: assetsRoot
    }, JSZip);
    assert.equal(badManifestReport.ok, false);
    assert.equal(badManifestReport.errors.some(msg => msg.includes('release-manifest.json')), true);

    fs.writeFileSync(manifestFile, originalManifestText, 'utf8');
    const lightZipPath = path.join(tagDir, latestLight.asset);
    const originalLightZip = fs.readFileSync(lightZipPath);
    const badZip = await JSZip.loadAsync(originalLightZip);
    const desc = JSON.parse(await badZip.file('extension.json').async('string'));
    desc.version = '8.8.8';
    badZip.file('extension.json', JSON.stringify(desc, null, 2) + '\n');
    fs.writeFileSync(lightZipPath, await badZip.generateAsync({type: 'uint8array'}));
    const mismatchedZipReport = await auditReleaseCatalog({
        root: repo,
        tag: targetTag,
        assetsDirectory: assetsRoot
    }, JSZip);
    assert.equal(mismatchedZipReport.ok, false);
    assert.equal(mismatchedZipReport.errors.some(msg => msg.includes('version 不一致')), true);

    // 4. 删除本地 ZIP 后测试缺失校验与远端 404 失败。
    fs.rmSync(lightZipPath);
    const missingReport = await auditReleaseCatalog({
        root: repo,
        tag: targetTag,
        assetsDirectory: assetsRoot,
        checkRemote: true,
        fetchImpl: async url => ({ok: url !== latestLight.downloadUrl, status: url === latestLight.downloadUrl ? 404 : 200})
    }, JSZip);
    assert.equal(missingReport.ok, false);
    assert.equal(missingReport.errors.some(msg => msg.includes('本地缺失发行包')), true);
    assert.equal(missingReport.errors.some(msg => msg.includes('HTTP 404')), true);
});
