# 头环通信模块

四语译文在相邻的 `src/locales/{zh-cn,en,zh-tw,ko}.json` 管理，入口 `messages` 仅绑定语言表；格式与校验见[原生 API](../../../../docs/native-api.md#集中-i18n-配置)。

主要维护 `src/index.ts`：原生 class / getInfo、集中中英繁韩 `messages`、菜单和内联 `getPython`。通用接口见[原生 API](../../../../docs/native-api.md)，支持配置见[库配置](../../../../docs/configuration.md)。

## 主控与初始化

使用 `headband` 适配、`communication` 命名空间，工具箱子分类为“头环”。当前公开支持 `controllers/aiblocksboard`；未知适配明确拒绝。

只有 `headband_init` 收集 `import Hiwonder` 并声明顶层变量 `headband = Hiwonder.HEADBAND(115200)`，`headband_status` 不隐式初始化。

| opcode | 默认值 / 类型 | Python |
| - | - | - |
| `headband_init` | command，无参数 | 顶层变量 `headband = Hiwonder.HEADBAND(115200)` |
| `headband_status` | `STATUS=1`（低/中/高），Boolean | `headband.concentration_level({STATUS})` |

## 菜单与多语言

`headbandstatus` 菜单包含 3 项，原始值固定为 `1`（低）、`2`（中）、`3`（高），沿用 1.4.0 协议与四语文案。

## 维护验证

```sh
node tools/cli/index.mjs check communication/headband
node tools/cli/index.mjs pack communication/headband
```

固件与真机头环串口联调需另行完成。
