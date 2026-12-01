# AiMecha X1 产品包

四语译文在相邻的 `src/locales/{zh-cn,en,zh-tw,ko}.json` 管理，入口 `messages` 仅绑定语言表；格式与校验见[原生 API](../../../../docs/native-api.md#集中-i18n-配置)。

本目录是 `aimechax` Python 拓展的唯一作者源。

- `metadata.json`：版本、卡片图片（`assets/cards/aimechax.png`）与类入口。
- `src/index.ts`：43 个积木、分组、控件、就近菜单、集中 i18n 配置与内联 Python 生成规则。

通过[原生包命令](../../../../docs/native-api.md)检查和打包；主控支持的模块与端口需在 `library/boards/` 对应主控配置中另行声明。

## 与 AiMech 双驱车（`aimech`）的差异

- 新增「云台控制」子分类（`group.8`）及 `gimbal_set_position` 积木：参数使用标准 `slider1000`（默认 `500`）与 `DURATION`（默认 `1000`），生成 `busservos.run(3,min(500, max(300, int({VALUE}))),{DURATION})`。
- 13 个底盘编码电机积木声明 `motor = Hiwonder.Car()` 时，统一在 `setups` 中附加 `motor.set_car_parameters(67,137)`（对应 `set_wheel_params` 默认轮径 `67` mm、轮距 `137` mm）。
- 原 1.4.0 VM 中已注释的 8 个串口积木不在本包范围内。发布前需人工对照积木文案、菜单顺序和 Python 输出，并重点验证 IMU 校准会覆盖普通 IMU 初始化、云台舵机位置钳位及底盘参数初始化去重。

`src/locales/<语言>.json` 按语言维护文案，入口 `messages` 仅绑定语言表，积木通过 `context.t(key)` 引用；`product.name` 在四语均为 `AiMecha X1`。简体中文、英文、繁体中文、韩文均提供完整 key 配置，参数名和菜单实际值不翻译。业务规则修改在 `src/index.ts` 完成，译文修改对应语言 JSON；仅有独立职责的复杂 Python 才另建资源文件。
