# AiMecha X 炮台

四语译文在相邻的 `src/locales/{zh-cn,en,zh-tw,ko}.json` 管理，入口 `messages` 仅绑定语言表；格式与校验见[原生 API](../../../../docs/native-api.md#集中-i18n-配置)。

主要维护 `src/index.ts`：`getInfo` 声明积木、菜单与控件，`messages` 集中维护简中/英文/繁中/韩文，`getPython` 就近声明 Python。卡片图标位于 `assets/cards/aimechax-cannon.png`，积木本身不带额外图标。通用规范见[原生 API](../../../../docs/native-api.md)。

## 适配与 Python 规则

本配件仅允许 `aimechax` 适配，保留 `actuator` 命名空间与 `#2D87C9` 配色，子分类直接复用产品名称。支持关系由[库配置](../../../../docs/configuration.md)管理。

使用任一积木时按需收集 `import Hiwonder` 与共享实例 `busservos = Hiwonder.BusServo()`，生成器自动去重；发射积木通过 `templateSelector` 按菜单实际值 `'1000'` 发射 `busservos.run(4,1000,10)`，未命中（包括 `'500'`）时回退普通 `template` `busservos.run(4,500,10)`。

| opcode | 参数默认值 / 控件 | Python 调用 |
| - | - | - |
| `aimechax_cannon_lift` | `VALUE=500`（`slider1000`）；`DURATION=1000`（`number`，毫秒） | `busservos.run(3,min(1000, max(0, int({VALUE}))),{DURATION})` |
| `aimechax_cannon_fire` | `ACTION='1000'`（`aimechax_fire`、`literal: true`、`acceptReporters: false`） | `'1000'` 输出 `busservos.run(4,1000,10)`，其余输出 `busservos.run(4,500,10)` |

`aimechax_fire` 菜单仅翻译显示文字，不可更改 `'1000'` / `'500'` 实际值，也不可把 `ACTION` 改成普通非字面量字符串；升降固定对应 3 号舵机、发射固定对应 4 号舵机。未知适配明确抛出异常拒绝。

## 维护检查

修改后检查所有 opcode、菜单值与 `templateSelector` 分支、位置限幅表达式以及四语切换一致性。编译检查使用 `node tools/cli/index.mjs check power/aimechax-cannon`，打包使用同命令的 `pack`。源码检查不能替代真实硬件验收。

```sh
node tools/cli/index.mjs check power/aimechax-cannon
node tools/cli/index.mjs pack power/aimechax-cannon
```
