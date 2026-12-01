# 360°积木电机维护

四语译文在相邻的 `src/locales/{zh-cn,en,zh-tw,ko}.json` 管理，入口 `messages` 仅绑定语言表；格式与校验见[原生 API](../../../../docs/native-api.md#集中-i18n-配置)。

[src/index.ts](../src/index.ts) 以一个 class、四语绑定和内联 Python 提供三个旧积木，当前版本 `0.0.1`。

仅对 AIBlocksBoard 开放 `hiwonder-direct` 直控适配，S1～S4 固定通道值保留 `1`～`4`，不读取机器人 IIC 端口表。速度控件分别使用 `slider`（配合 `oriention3` 正转 `1`／反转 `-1`）和 `slider100`，默认值均为 `80`。界面语言只翻译文字，不改协议值和工程字段。

| 完整旧类型 | Python 模板 |
| - | - |
| `actuator_set_servo_motor_speed` | `servos.set_speed({SERVO},{SPEED} * {ORIENTION})` |
| `actuator_set_servo_motor_speed_arg` | `servos.set_speed({SERVO},{SPEED})` |
| `actuator_set_servo_motor_stop` | `servos.set_speed({SERVO},0)` |

规则按需收集 `servos = Hiwonder.Servos_Controller()`，调速积木额外收集按通道参数替换后的 `servos.set_speed({SERVO}, 0)` setup 初始化语句并按完整字符串去重。主板入口提供 Hiwonder 等 import。块图标使用包内原始 `assets/motor.svg`，卡片封面使用 `assets/cards/motor-360.png`。

~~~sh
npm run ext -- check power/motor-360
npm run ext -- pack power/motor-360
~~~

检查和打包不代表真实电机、方向及设备 SDK 验收通过。
