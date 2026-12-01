# 点阵模块（IO 接口）维护说明

四语译文在相邻的 `src/locales/{zh-cn,en,zh-tw,ko}.json` 管理，入口 `messages` 仅绑定语言表；格式与校验见[原生 API](../../../../docs/native-api.md#集中-i18n-配置)。

[src/index.ts](../src/index.ts) 以一个 class、四语绑定和内联 Python 提供六个 `aidoggy_*` 旧积木，当前版本 `0.0.1`。

## 主控与驱动

仅面向 AiDoggy 的 `hiwonder-dev-io-aidoggy` 适配，端口菜单为 `aidoggy_io_port`（E=`5`、F=`6`），默认端口通过 `this.context.defaultPort(opcode, 'PORT')` 读取库配置。

使用 `Hiwonder_DEV.DEV_LEDMatrix_IO(Hiwonder_DEV.Port({PORT}))` 初始化，按端口隔离对象 `ledMatrix_{PORT}`，E/F 端口同时使用时互不覆盖。未知 `variant` 直接抛错，不静默回退到 IIC 或普通 DEV 点阵驱动（普通点阵见 [点阵屏](../../dot-matrix/docs/README.md)）。

## 积木与生成规则

| 完整旧类型 | Python 模板 |
| - | - |
| `display_aidoggy_matrixLed_brightness` | `ledMatrix_{PORT}.setBrightness({BRIGHT})` |
| `display_aidoggy_matrixLed_show_num` | `ledMatrix_{PORT}.showNum({DATA})` |
| `display_aidoggy_matrixLed_show_str` | `ledMatrix_{PORT}.drawStr({XPOS},{YPOS},{STR},{SCROLL})` |
| `display_aidoggy_matrixLed_pos_onoff` | `ledMatrix_{PORT}.setLedOnOff({XPOS},{YPOS},{LEDSTATUS})` |
| `display_aidoggy_matrix_led` | `ledMatrix_{PORT}.drawBitMap(({MATRIX.bitmap}))` |
| `display_aidoggy_clear_matrix_led` | `ledMatrix_{PORT}.clear()` |

亮度使用 `slider8`（默认 `8`），图案使用 `led_matrix`（默认 128 位全亮位图，由 `{MATRIX.bitmap}` 展开）。`scroll` 菜单实际值为 `False`/`True`（默认 `False`），`ledstatus` 菜单实际值为 `1`/`0`（默认 `1`）。块图标使用 `assets/dot.svg`，卡片封面使用 `assets/cards/dot-matrix-io.png`。

~~~sh
npm run ext -- check output/dot-matrix-io
npm run ext -- pack output/dot-matrix-io
~~~

检查和打包不代表真实设备、IO 端口及固件 SDK 验收通过。
