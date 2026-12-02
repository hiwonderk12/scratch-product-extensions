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

## 2. 批量打包与完整性模型

使用 `release prepare` 批量编译原生模块并生成待上传资产，**不会修改** `catalog.json`，也不执行远端上传或发布：

```sh
# 预览待发版差异（默认 --changed，仅选中相对产品 catalog.json 新增或升级的模块）
node tools/cli/index.mjs release prepare --tag <TAG> --changed --dry-run

# 仅打包变更模块（或用 --all 全量打包，或用 --modules input/a,output/b 指定模块）
node tools/cli/index.mjs release prepare --tag <TAG> --changed
```

命令在 `dist/release-assets/<TAG>/`（`dist/` 已被 `.gitignore` 忽略，不提交二进制产物；目录已存在时拒绝覆盖）输出：

- 单个模块包 `<id>-<version>.zip`（文件名与产品 `catalog.json` 中的 `asset` 一致，单包上限 10 MiB）。
- 伴随校验文件 `SHA256SUMS.txt`（GNU `sha256sum` 兼容格式，按文件名排序）。
- 伴随清单 `release-manifest.json`（`formatVersion: 1`，记录 `profile`、`tag`、`libraryVersion` 及每个资产的 `moduleId`、`version`、`size`、`sha256`、`downloadUrl`）。

> **兼容契约说明**：为保持与软件端历史索引解析协议兼容，根 `catalog.json`（`formatVersion: 3`）和各产品 `catalog.json`（`formatVersion: 2`）**不新增 `sha256` 或 `productIcons` 等字段**；校验和与资产清单仅作为伴随文件存放在 Release ZIP 同级目录中。

## 3. 审计与 GitHub Release 操作

### 3.1 离线目录与本地资产核对

上传前在本地同时校验目录一致性、作者源码对齐度，以及待上传目录内 ZIP、`SHA256SUMS.txt` 和 `release-manifest.json` 的自洽性：

```sh
# 可选：用系统 sha256sum 校验伴随摘要文件
(cd dist/release-assets/<TAG> && sha256sum -c SHA256SUMS.txt)

# 离线核对目录结构、版本序与本地资产完整性（要求源码与目录已对齐时加 --require-aligned）
node tools/cli/index.mjs release audit --assets-dir dist/release-assets/<TAG> --tag <TAG> [--require-aligned]
```

如果新模块或新版本尚未追加到产品 `catalog.json`，可先不带 `--tag` 执行 `node tools/cli/index.mjs release audit` 检查既有历史，待确认上传与 `release add` 提案后再做针对 `<TAG>` 的完整审计。

### 3.2 手工发布与 `.github/workflows/release-assets.yml`

仓库提供手动触发的工作流 `.github/workflows/release-assets.yml`（基于 `main` 分支执行 `npm run check` 与 `npm test`），支持三种 `mode`：

| 方式 / 模式 | 适用场景 | 行为与产物 |
| - | - | - |
| `prepare-only` | 仅在 CI 打包与离线审计 | 按 `scope`（`all` / `changed`）运行 `release prepare`、`sha256sum -c` 与 `release audit`，将 `dist/release-assets/<TAG>` 上传为工作流 Artifact（`<TAG>-assets`） |
| `draft-release` | 自动创建或更新草稿 Release | 在上述打包审计后，针对 `main` 创建（或更新未发布的）**Draft Release**，上传全部 `*.zip`、`SHA256SUMS.txt` 与 `release-manifest.json`；**绝不自动公开**，且遇到已公开 Release 时拒绝修改 |
| `verify-remote` | 正式公开后匿名可达性验收 | 运行 `release audit --check-remote --tag <TAG>`；勾选 `verify_checksums` 时追加 `--verify-checksums` 逐包比对远端 `SHA256SUMS.txt` |

无论是手工操作 GitHub Release 还是配合 `draft-release` 工作流，**必须严格遵守以下上线顺序**：

1. **创建 Draft Release**：以 `<TAG>` 基于 `main` 创建草稿 Release（工作流 `draft-release` 会自动完成此步）。
2. **上传全部单包与伴随文件**：上传本批全部 `<id>-<version>.zip` 以及 `SHA256SUMS.txt`、`release-manifest.json`。文件名必须与各产品 `catalog.json` 中的 `asset` 完全一致；不得将多个 ZIP 再打成一个合集包，GitHub 自动生成的源码归档也不能替代单包资产。
3. **检查并公开 Release**：确认草稿内资产数量与文件名齐全后，人工将 Draft Release 发布为正式可见状态。
4. **更新并推送 `main` 目录索引**：使用 `release add` 生成产品历史提案并审阅写入 `products/<分类>/<模块>/catalog.json`，再通过 `catalog --products ./products --status published --output ...` 派生更新根 `catalog.json`，确认无误后推送到 `main`。确保公开目录生效时，对应 Release 下载链接已可匿名访问。
5. **远端匿名验收**：目录推送后执行远端直链与校验和核对（或触发工作流 `verify-remote` 模式）：

```sh
node tools/cli/index.mjs release audit --check-remote --verify-checksums --tag <TAG>
```

## 4. `candidate` 晋升与不可变规则

- **先 `candidate` 验证，后 `published` 正式生效**：新追加的发行记录默认应先以 `candidate` 在独立测试目录或候选提案中验证下载、安装、四语和工程恢复，确认无误后再以 `published` 合并到正式产品 `catalog.json` 与根 `catalog.json`。当产品 `catalog.json` 顶层为 `published` 时，其 `packages[]` 内所有条目都必须为 `published`，只有产品状态为 `published` 的产品才会进入 `published` 根索引。
- **已发布版本与资产绝对不可变**：严禁覆盖、重新打包替换或删除已公开 Release tag 下的任何 ZIP 资产、产品历史条目或旧 tag，以确保旧课程 `v1`/`v2` 版本锁仍可离线或联网恢复原有快照。
- **漏传或错包修复方式**：
  - 若 Release **仍处于 Draft 未公开状态**，可直接在草稿中补传或替换对应资产（`draft-release` 模式也允许在草稿期 `--clobber` 更新），核对校验和后再公开。
  - 若 Release **已经公开**，禁止原地替换旧资产；必须递增模块 `metadata.json` 的补丁版本号（例如 `0.0.1` -> `0.0.2`），使用新的 Release tag 重新打包、上传并在 `catalog.json` 追加新版本条目。
