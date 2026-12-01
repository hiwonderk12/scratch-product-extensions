# AiMecha X 机械臂

四语译文在相邻的 `src/locales/{zh-cn,en,zh-tw,ko}.json` 管理，入口 `messages` 仅绑定语言表；格式与校验见[原生 API](../../../../docs/native-api.md#集中-i18n-配置)。

主要维护 `src/index.ts`：`getInfo` 声明积木与 `slider1000`/`number` 控件，`messages` 集中维护简中/英文/繁中/韩文，`getPython` 就近声明 Python。卡片图标位于 `assets/cards/aimechax-arm.png`，积木图标位于 `assets/claw.svg`。通用规范见[原生 API](../../../../docs/native-api.md)。

## 适配与 Python 规则

本配件仅允许 `aimechax` 适配，保留 `actuator` 命名空间与 `#2D87C9` 配色，子分类直接复用产品名称。支持关系由[库配置](../../../../docs/configuration.md)管理。

使用任一积木时按需收集 `import Hiwonder` 与共享实例 `busservos = Hiwonder.BusServo()`，生成器自动去重；模板使用 `min(1000, max(0, int({VALUE})))` 对位置值限幅。

| opcode | 参数默认值 / 控件 | Python 调用 |
| - | - | - |
| `aimechax_arm_lift` | `VALUE=500`（`slider1000`）；`DURATION=1000`（`number`，毫秒） | `busservos.run(2,min(1000, max(0, int({VALUE}))),{DURATION})` |
| `aimechax_arm_claw` | `VALUE=500`（`slider1000`）；`DURATION=1000`（`number`，毫秒） | `busservos.run(1,min(1000, max(0, int({VALUE}))),{DURATION})` |

升降固定对应 2 号舵机、机械爪固定对应 1 号舵机；两积木保留 `assets/claw.svg` 图标，不可改成端口菜单或更改参数名与 `actuator` 命名空间。未知适配明确抛出异常拒绝。

## 维护检查

修改后检查所有 opcode、滑块与时长默认值、位置限幅表达式、图标资源以及四语切换一致性。编译检查使用 `node tools/cli/index.mjs check power/aimechax-arm`，打包使用同命令的 `pack`。源码检查不能替代真实硬件验收。

```sh
node tools/cli/index.mjs check power/aimechax-arm
node tools/cli/index.mjs pack power/aimechax-arm
```
