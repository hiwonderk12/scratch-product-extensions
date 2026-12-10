# 标准自包含拓展包规范（Schema v2）

每个 WonderLab 拓展包都是独立、免构建的纯文件目录，右键压缩成 ZIP 即可直接导入。

## 1. 标准目录结构

```text
my-sensor/
├── config.json          # 必填：包元数据（外设包在此声明 support 主控列表与可选 overrides）
├── support.json         # 仅主控包（robots/*、controllers/*）必填：自身端口表与默认驱动基线
├── assets/              # 可选：固定文件名自动识别
│   ├── logo.png         # 扩展中心卡片图标（自动加载为 context.logo）
│   └── block.svg        # 积木图标（自动加载为 context.blockIcon，按需显式引用）
└── src/
    ├── index.js         # 必填：纯 JS 类入口，module.exports = ClassName
    └── locales/         # 可选：四语翻译目录，宿主自动读取供 context.t() 使用
        ├── zh-cn.json
        ├── en.json
        ├── zh-tw.json
        └── ko.json
```

## 2. `config.json` 字段说明

| 字段 | 级别 | 类型 | 说明 |
| - | - | - | - |
| `id` | **必填** | `string` | 官方包使用 `"<category>/<slug>"`（如 `"input/line-4"`、`"robots/aidoggy"`），与目录及后台 `product_name` 保持 1:1 一致；第三方本地自定义包可直接写短 id（如 `"my-sensor"`，正则 `^[a-z][a-z0-9-]*$`） |
| `name` | **必填** | `string \| { "zh-cn": string, "en"?: string, "zh-tw"?: string, "ko"?: string }` | 单语或通用品牌名可直接写字符串；需要四语时写多语言对象（必须包含 `zh-cn`） |
| `version` | **必填** | `string` | 语义化版本号（如 `"1.0.0"`） |
| `portType` | 按规则可选 | `"IIC" \| "IO" \| "none"` | 传感器（`input`、`output` 及无分类前缀的自定义包）**省略默认 `"IIC"`**；IO 传感器显式写 `"IO"`；无端口写 `"none"`；`power`、`communication` 与主控包省略（默认无端口，IIC 动力模块如 `power/iic-pwm` 显式写 `"IIC"`） |
| `support` | 按规则可选（官方外设必填，小白包可省略） | `string[]` | 声明该外设模块支持的主控短 id 数组（如 `["aiblocksboard", "aidoggy", "aimech"]`）。新增模块无需修改任何主控包；自定义小白包**省略 `support` 时默认允许在所有主控下加载**；空数组 `[]` 表示暂不挂载到任何主控 |
| `overrides` | 进阶可选（仅外设包） | `Record<string, Override>` | 按主控短 id 对偏离默认行为的少数特例做局部覆写，支持 `driver`、`portType`、`defaultPort`、`ports`、`namespace`（例如 `minihexa` 上 `infrared-sensor` 覆写 `{"portType": "IO"}`、`aidoggy` 上 `dot-matrix` 覆写 `{"defaultPort": 3}`） |
| `namespace` | 进阶可选 | `string` | Scratch 积木扩展 ID（如官方共享分类 `"sensor"` / `"display"` / `"actuator"` / `"communication"`）；省略时默认取短 id 去除 `-`（如 `"my-sensor"` → `"mysensor"`） |
| `category` | 进阶可选 | `string` | 当 `id` 已包含 `"<category>/"` 前缀时自动推导、无需重复填写 |
| `description` | 进阶可选 | `string \| LocalizedMap` | 扩展卡片简介 |
| `color` | 进阶可选 | `string` (`#RRGGBB`) | 默认主题色 |
| `entry` / `icon` / `blockIcon` | 进阶可选 | `string` | 自定义入口或图标相对路径，默认分别为 `src/index.js`、`assets/logo.png`、`assets/block.svg` |

> 注意：旧版 `type` 字段已废弃，请使用分类前缀（或 `category`）与 `portType`。

## 3. 主控 `support.json`（仅 `robots/*` 与 `controllers/*`）

每个主控包完全自包含，只维护自身硬件属性（端口表与默认驱动基线），**不再维护下游传感器清单**，后续新增任意外设模块均无需修改主控包：

```json
{
  "port": {
    "IIC": [
      { "text": "A", "value": 1 },
      { "text": "B", "value": 2 }
    ],
    "IO": [
      { "text": "E", "value": 5 },
      { "text": "F", "value": 6 }
    ]
  },
  "driver": {
    "IIC": "hiwonder-dev-port-aidoggy",
    "IO": "hiwonder-dev-io-aidoggy",
    "power": "hiwonder-actuator",
    "communication": "ps3"
  }
}
```

- `port`：声明本主控拥有的 `IIC` / `IO` 端口数组（每项 `{ text, value }`，`value` 支持数字或字符串，宿主自动统一为字符串）。无某类端口时省略该键（如 AI 机甲无 `IO`、`miniHexa` 无多路 `IIC`）。
- `driver`：按接口或分类指定默认驱动标识（解析顺序：模块 `config.overrides[board].driver` → 主控 `driver[portType]` → `driver[category]` → `driver.default` → `'default'`）。
- **模块反向声明示例**（外设 `config.json`）：
  ```json
  {
    "id": "output/dot-matrix",
    "name": { "zh-cn": "点阵模块(IIC接口)", "en": "Dot matrix module (IIC)" },
    "version": "0.0.5",
    "namespace": "display",
    "support": ["aiblocksboard", "aidoggy", "aimech"],
    "overrides": {
      "aidoggy": { "defaultPort": 3 }
    }
  }
  ```

## 4. `src/index.js` 与宿主注入 `context`

入口文件为纯 CommonJS，末尾导出类：`module.exports = MyBlocks;`。禁止使用相对路径 `import` / `require`。

| 属性 / 方法 | 返回值 | 说明 |
| - | - | - |
| `context.locale` | `'zh-cn' \| 'en' \| 'zh-tw' \| 'ko'` | 当前界面语言 |
| `context.name` | `string` | 当前语言下的产品显示名 |
| `context.t(keyOrMap, fallback?)` | `string` | 自动读取 `src/locales/<locale>.json`（回退 `zh-cn.json` → `fallback` → 原 `key`），也支持直接传多语言对象 |
| `context.logo` | `string \| undefined` | `assets/logo.png` 的 Data URI |
| `context.blockIcon` | `string \| undefined` | `assets/block.svg` 的 Data URI（**不会自动注入积木**，需要图标的积木显式写 `blockIconURI: this.context.blockIcon`） |
| `context.asset(relPath)` | `string \| undefined` | 读取 `assets/` 下任意额外图片（如菜单图标）的 Data URI |
| `context.board` | `string \| null` | 当前主控短 id（如 `'aidoggy'`、`'minihexa'`、`'aiblocksboard'`） |
| `context.driver`（别名 `variant`） | `string` | 当前主控解析出的驱动标识 |
| `context.portType` | `'IIC' \| 'IO' \| null` | 当前模块生效接口类型 |
| `context.ports(type?)` | `Array<{text, value}>` | 当前主控对应端口列表（无端口返回 `[]`） |
| `context.hasPorts` | `boolean` | 等价于 `context.ports().length > 0` |
| `context.portMenu(type?)` | `{ acceptReporters: false, items }` | 直接赋值给 `getInfo().menus[name]` 的端口下拉菜单 |
| `context.defaultPort()` | `string` | 当前主控/覆写解析出的默认端口值（字符串） |

## 5. 积木类型与自定义参数控件

- `blockType`：`'command'`（命令块）、`'reporter'`（数值/文本报告块）、`'Boolean'`（布尔块）、`'hat'`（事件帽子块），以及工具箱分组项 `{ subCategory: '...' }` 与分隔线 `{ blockType: 'separator' }`。
- 参数 `type`：除标准 `'string'`、`'number'`、`'Boolean'`、`'color'`、`'angle'` 外，还支持 WonderLab 专用控件：
  - 巡线状态：`line4`、`line6`、`line8`
  - 点阵绘制：`led_matrix`
  - 滑动条：`slider8`、`slider100`、`slider180`、`slider180z`、`slider240`、`slider270`、`slider255` 等
  - 颜色块与大文本：`square_color`、`largetext`
- 参数 `literal: true`：配合菜单使用时，Python 生成直接填入菜单原始 `value` 而不额外包裹引号。
