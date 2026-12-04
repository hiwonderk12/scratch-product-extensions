# 发版打包、校验与 Release 运维

本手册说明 `main` 分支官方产品包的日常发版流程、批量打包与完整性校验模型，以及 GitHub Release 与目录同步顺序。目录结构与版本锁协议见[官方 Release、版本索引与原生下载](native-catalog.md)与[包版本与项目恢复](versions-and-projects.md)，命令参数细节见[CLI 手册](cli.md)。

## 1. `main` 分支源码到发版流程

1. **更新作者源码与模块版本**：在对应 `products/<分类>/<模块>/` 修改源码与四语文案后，按 SemVer 递增该模块 `metadata.json` 的 `version`。纯积木、文案或单模块实现修复只递增模块 `version`。
2. **按需协调库配置版本**：仅当主控支持表（`library/boards/*.json`）、端口定义（`library/ports.json`）、占位符或共享库快照发生变化时，才同步递增根目录 `library.config.json` 的 `version`，并与受影响主控／模块配套验证。
3. **本地基线检查**：发版前先执行全仓静态校验与测试（与 `.github/workflows/ci.yml` 对 `main` 分支的检查一致）：

```sh
npm run check
npm test
```

4. **正式发版前必跑历史身份门禁**：按下节使用 `--history ... --require-history` 执行准备与目标发行审计。只有当前 catalog 的结构检查、未提供历史的 CI 绿灯，都不能作为防止同版本重发的证明。先保留已公开 Release 的 manifest/ZIP 和更新前的客户端内置资源，再同步或清理本地目录。

## 2. 批量打包与完整性模型

使用 `release prepare` 批量编译原生模块并生成待上传资产，**不会修改** `catalog.json`，也不执行远端上传或发布：

```sh
# 预览待发版差异（默认 --changed，仅选中相对产品 catalog.json 新增或升级的模块）
node tools/cli/index.mjs release prepare --tag <TAG> --changed --dry-run --history /path/to/old-release-assets --history /path/to/retained-builtin --require-history

# 仅打包变更模块（或用 --all 全量打包，或用 --modules input/a,output/b 指定模块）
node tools/cli/index.mjs release prepare --tag <TAG> --changed --history /path/to/old-release-assets --history /path/to/retained-builtin --require-history
```

命令在 `dist/release-assets/<TAG>/`（`dist/` 已被 `.gitignore` 忽略，不提交二进制产物；目录已存在时拒绝覆盖）输出：

- 单个模块包 `<id>-<version>.zip`（文件名与产品 `catalog.json` 中的 `asset` 一致，单包上限 10 MiB）。
- 伴随校验文件 `SHA256SUMS.txt`（GNU `sha256sum` 兼容格式，按文件名排序）。
- 伴随清单 `release-manifest.json`（`formatVersion: 1`，记录 `profile`、`tag`、`libraryVersion` 及每个资产的 `moduleId`、`version`、`size`、`sha256`、`downloadUrl`）。

> **兼容契约说明**：为保持与软件端历史索引解析协议兼容，根 `catalog.json`（`formatVersion: 3`）和各产品 `catalog.json`（`formatVersion: 2`）**不新增 `sha256` 或 `productIcons` 等字段**；校验和与资产清单仅作为伴随文件存放在 Release ZIP 同级目录中。

### 2.1 历史输入与验证边界

`prepare` 与 `audit` 共用公开工具 `tools/cli/release-identity.mjs`，无需客户端仓库或内部报告。`--history PATH` 可重复传入，也可在 API 中使用 `historyInputs: [path1, path2]`、`requireHistory: true`。

历史证据支持：

- **已发行 ZIP**：传入单个 ZIP，或递归包含旧 Release ZIP 的目录。即使某个版本未写进当前 catalog，也会按包内 `profile/moduleId/version` 登记身份。
- **已发布 manifest**：传入保存的 `release-manifest.json`，并将其列出的原始 ZIP 放在同级目录。先核对每包大小、SHA-256、模块及快照身份，再读取完整包内容。传入 Release 目录时会自动使用该文件；坏清单不能回退为只扫描 ZIP。仅有 manifest 而缺 ZIP 不足以验证历史，命令会失败；不自动联网补下载。
- **保留的解包/内置资源**：普通解包目录包含 `extension.json`、其引用的库快照、入口和资源。共享快照布局则以输入目录为根，递归查找产品 `extension.json`，从根下 `libraries/<libraryVersion>.json` 读取固定快照；此布局下自动生成的产品级 `resources.js` 不作为发行资产。应传整个保留目录，不能仅传其中缺少共享快照的产品子目录。

**正式发行必须使用 `--require-history`**。未提供、空目录、路径不存在、损坏包、错误 profile、清单缺包或共享快照缺失均失败。非严格兼容模式不传历史时只做原有检查，并明确警告“未验证历史身份”，不代表已防重发。指定的任何历史输入失败都会报错，不会静默跳过；但工具无法证明维护者提供了所有历史，仍须归档并提供每个已公开批次和保留的旧内置。

同 `profile/moduleId/version` 下，描述符、完整库快照、代码或资源发生变化均为冲突。JSON 忽略排版与对象键序，代码/资源按字节比较，不以压缩包摘要替代语义身份。`prepare` 在筛选 `--changed` **之前**检查所有作者模块的 metadata 与展开快照，避免 unchanged 隐藏冲突；实际准备时还在写入任何 ZIP 前比较所选模块的完整编译资产。`--dry-run` 不编译、不生成 ZIP，仅验证计划及 metadata/快照，报告 `payloadChecked: false`，不能替代实际准备的资产门禁。

`audit` 不带 `--tag` 时还会核对历史输入彼此之间的冲突，包含当前 catalog 漏记的版本。带 `--tag` 时只对照目标发行身份，允许用新 patch 修复后继续发行，而不要求覆盖已公开的旧冲突包。要证明待验 ZIP 的代码/资源身份，还必须提供 `--assets-dir`；纯目录/快照审计不是完整资产审计。目标 tag 尚未登记产品历史时会报错，应先在独立候选工作副本登记，再做完整目标审计。

历史已损坏时应记录风险、递增相应模块 patch 并发新包；不得改旧 catalog、旧 ZIP 或旧 tag 来让全历史审计转绿。新 Release tag 与库快照版本相互独立，配置内容没变就保持完整快照版本，不要仅因新 tag 重打同版本旧包。

## 3. 审计与 GitHub Release 操作

### 3.1 离线目录与本地资产核对

上传前在本地同时校验目录一致性、作者源码对齐度，以及待上传目录内 ZIP、`SHA256SUMS.txt` 和 `release-manifest.json` 的自洽性：

```sh
# 可选：用系统 sha256sum 校验伴随摘要文件
(cd dist/release-assets/<TAG> && sha256sum -c SHA256SUMS.txt)

# 离线核对目录结构、版本序与本地资产完整性（要求源码与目录已对齐时加 --require-aligned）
node tools/cli/index.mjs release audit --assets-dir dist/release-assets/<TAG> --tag <TAG> --history /path/to/old-release-assets --history /path/to/retained-builtin --require-history [--require-aligned]
```

如果新模块或新版本尚未追加到产品 `catalog.json`，可先不带 `--tag` 执行 `node tools/cli/index.mjs release audit` 检查既有历史，待确认上传与 `release add` 提案后再做针对 `<TAG>` 的完整审计。

上述无历史参数的命令仅作目录检查。正式发版审批仍须运行本节带 `--require-history` 的命令；新的候选记录应在隔离工作副本验证，不得提前把尚未上传的版本写成正式 `published`。

### 3.2 手工发布与 `.github/workflows/release-assets.yml`

仓库提供手动触发的工作流 `.github/workflows/release-assets.yml`（基于 `main` 分支执行 `npm run check` 与 `npm test`），支持三种 `mode`：

| 方式 / 模式 | 适用场景 | 行为与产物 |
| - | - | - |
| `prepare-only` | 仅在 CI 打包与离线审计 | 按 `scope`（`all` / `changed`）运行 `release prepare`、`sha256sum -c` 与 `release audit`，将 `dist/release-assets/<TAG>` 上传为工作流 Artifact（`<TAG>-assets`） |
| `draft-release` | 自动创建或更新草稿 Release | 在上述打包审计后，针对 `main` 创建（或更新未发布的）**Draft Release**，上传全部 `*.zip`、`SHA256SUMS.txt` 与 `release-manifest.json`；**绝不自动公开**，且遇到已公开 Release 时拒绝修改 |
| `verify-remote` | 正式公开后匿名可达性验收 | 运行 `release audit --check-remote --tag <TAG>`；勾选 `verify_checksums` 时追加 `--verify-checksums` 逐包比对远端 `SHA256SUMS.txt` |

**现有工作流不自动取得完整旧 Release 或旧内置，不能代替历史门禁。** 使用 CI 产物时，维护者仍必须在相同源码 revision 的工作副本提供保留历史，先执行带 `--require-history` 的 prepare 预检，再用本批实际 CI 产物作为 `--assets-dir`，在隔离候选目录中执行带 `--require-history` 的目标 tag audit。两项均通过才能人工公开 Release；没有这些输入和结果的绿色 CI，不构成正式发布审批。历史文件与本地验证结果不提交到公开仓库。

无论是手工操作 GitHub Release 还是配合 `draft-release` 工作流，**必须严格遵守以下上线顺序**：

1. **创建 Draft Release**：以 `<TAG>` 基于 `main` 创建草稿 Release（工作流 `draft-release` 会自动完成此步）。
2. **上传全部单包与伴随文件**：上传本批全部 `<id>-<version>.zip` 以及 `SHA256SUMS.txt`、`release-manifest.json`。文件名必须与各产品 `catalog.json` 中的 `asset` 完全一致；不得将多个 ZIP 再打成一个合集包，GitHub 自动生成的源码归档也不能替代单包资产。
3. **检查并公开 Release**：确认草稿内资产数量与文件名齐全，并完成上述 `--require-history` 门禁及候选安装/恢复验证后，人工将 Draft Release 发布为正式可见状态。不得省略历史门禁，或以单次 CI 打包成功替代。
4. **更新并推送 `main` 目录索引**：使用 `release add` 生成产品历史提案并审阅写入 `products/<分类>/<模块>/catalog.json`，再通过 `catalog --products ./products --status published --output ...` 派生更新根 `catalog.json`，确认无误后推送到 `main`。确保公开目录生效时，对应 Release 下载链接已可匿名访问。
5. **远端匿名验收**：目录推送后执行远端直链与校验和核对（或触发工作流 `verify-remote` 模式）：

```sh
node tools/cli/index.mjs release audit --check-remote --verify-checksums --tag <TAG> --history /path/to/old-release-assets --history /path/to/retained-builtin --require-history
```

## 4. `candidate` 晋升与不可变规则

- **先 `candidate` 验证，后 `published` 正式生效**：新追加的发行记录默认应先以 `candidate` 在独立测试目录或候选提案中验证下载、安装、四语和工程恢复，确认无误后再以 `published` 合并到正式产品 `catalog.json` 与根 `catalog.json`。当产品 `catalog.json` 顶层为 `published` 时，其 `packages[]` 内所有条目都必须为 `published`，只有产品状态为 `published` 的产品才会进入 `published` 根索引。
- **已发布版本与资产绝对不可变**：严禁覆盖、重新打包替换或删除已公开 Release tag 下的任何 ZIP 资产、产品历史条目或旧 tag，以确保旧课程 `v1`/`v2` 版本锁仍可离线或联网恢复原有快照。
- **漏传或错包修复方式**：
  - 若 Release **仍处于 Draft 未公开状态**，可直接在草稿中补传或替换对应资产（`draft-release` 模式也允许在草稿期 `--clobber` 更新），核对校验和后再公开。
  - 若 Release **已经公开**，禁止原地替换旧资产；必须递增模块 `metadata.json` 的补丁版本号（例如 `0.0.1` -> `0.0.2`），使用新的 Release tag 重新打包、上传并在 `catalog.json` 追加新版本条目。
