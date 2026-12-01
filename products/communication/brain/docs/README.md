# 脑控通信模块

四语译文在相邻的 `src/locales/{zh-cn,en,zh-tw,ko}.json` 管理，入口 `messages` 仅绑定语言表；格式与校验见[原生 API](../../../../docs/native-api.md#集中-i18n-配置)。

主要维护 `src/index.ts`：原生 class / getInfo、集中中英繁韩 `messages`、菜单和内联 `getPython`。通用接口见[原生 API](../../../../docs/native-api.md)，支持配置见[库配置](../../../../docs/configuration.md)。

## 主控与初始化

使用 `brain` 适配、`communication` 命名空间，工具箱子分类为“脑控”。当前公开支持 `controllers/aiblocksboard`；未知适配明确拒绝。

只有 `brain_init` 收集 `import Hiwonder` 并声明顶层变量 `headband = Hiwonder.HEADBAND({VALUE})`（默认波特率 `9600`），`brain_oriention` 不隐式初始化。

| opcode | 默认值 / 类型 | Python |
| - | - | - |
| `brain_init` | `VALUE=9600`，number | 顶层变量 `headband = Hiwonder.HEADBAND({VALUE})` |
| `brain_oriention` | `ORIENTION=1`（向上/向下/向左/向右/发射/停止），Boolean | `headband.read_data() == b'{ORIENTION}'` |

## 菜单与多语言

`headbandoriention` 菜单包含 6 项，原始值固定为 `1`（向上）至 `6`（停止），沿用 1.4.0 协议与四语文案。

## 维护验证

```sh
node tools/cli/index.mjs check communication/brain
node tools/cli/index.mjs pack communication/brain
```

固件与真机脑控设备串口联调需另行完成。
