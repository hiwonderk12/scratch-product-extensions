---
name: product-extension
description: 编写或维护 WonderLab 标准自包含纯 JS 积木拓展包（config.json + support.json + src/index.js + locales + 固定资产），支持直接右键压缩 ZIP 导入 WonderLab，无需 TypeScript、CLI 或构建步骤。
---

# WonderLab 标准积木拓展包开发技能（Schema v2）

## 适用范围

- 编写第三方自定义积木包或维护 `products/<category>/<slug>/` 官方自包含产品包。
- 不用于 WonderLab 编辑器运行时、固件协议或 C 后端。

## 核心红线

1. **零构建纯文件**：入口必须是纯 JavaScript `src/index.js`（CommonJS `module.exports = ClassName`），禁止 TypeScript、相对路径 `import`/`require`、外部总表 `library/` 或 `catalog.json`。
2. **`config.json` 极简规则**：
   - 必填仅 `id`、`name`、`version`。
   - 官方包 `id` 使用 `"<category>/<slug>"`（与目录及后台 `product_name` 一致，省略 `category`）；第三方自定义包直接写短 `id`（如 `"my-sensor"`）。
   - 禁止使用已废弃的 `type` 字段；传感器（`input`/`output` 及无分类前缀自定义包）默认 `portType: "IIC"` 可省略，IO 传感器显式写 `"portType": "IO"`，无端口写 `"none"`；`power`/`communication`/主控包默认无端口可省略（IIC 动力如 `power/iic-pwm` 显式写 `"IIC"`）。
   - **支持关系由外设模块自身声明**：官方外设包在 `config.json` 中声明 `"support": ["aiblocksboard", "aidoggy", ...]`（支持的主控短 id 数组）以及可选的按主控 `"overrides": { "<board>": { portType, defaultPort, ports, namespace } }`，新增模块无需修改任何主控包；第三方小白自定义包**省略 `support` 时默认允许在所有主控下加载**。
   - 共享分类官方包保留 `"namespace": "sensor" | "display" | "actuator" | "communication" | "xarm"`；其余包省略自动使用短 `id` 去除 `-`。
3. **主控包自包含 `support.json`**：
   - 仅 `robots/*` 与 `controllers/*` 提供同级 `support.json`，禁止 `extends`。
   - 仅声明自身硬件端口表：`port`（`IIC` / `IO` 数组 `{text, value}`，无该接口则省略），**不再维护下游传感器清单、默认 `driver` 或按模块 `overrides`**。
4. **固定资产与显式图标**：
   - `assets/logo.png` 自动加载为 `context.logo`。
   - `assets/block.svg` 自动加载为 `context.blockIcon`，**不会自动注入到积木**，在需要图标的积木上显式写 `blockIconURI: this.context.blockIcon`。
   - 额外图片用 `this.context.asset('assets/...')`。
5. **动态端口与多语言**：
   - 宿主自动读取 `src/locales/{zh-cn,en,zh-tw,ko}.json` 供 `this.context.t(key)` 使用；包名用 `this.context.name`。
   - 端口下拉用 `this.context.portMenu()` / `this.context.ports()` / `this.context.defaultPort()`，并用 `this.context.board` / `this.context.portType` / `this.context.hasPorts` 处理跨主控差异（含 `miniHexa` 无 IIC 下拉分支与未知主控平滑兜底）。

## 交付检查

1. 校验 `config.json`（及主控 `support.json`）与 `src/locales/*.json` 为合法 JSON。
2. 校验 `node --check src/index.js` 通过且无相对 `import`/`require`。
3. 直接右键压缩目标包目录为 `.zip`（平铺或单层顶层目录均可），即可直接导入 WonderLab 或上传后台。
