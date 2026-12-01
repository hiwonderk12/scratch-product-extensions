// IO接口点阵屏：仅面向 AiDoggy 的 IO 端口 E/F（5/6），与 IIC 点阵区分命名空间外设对象。
import type {ExtensionContext, ExtensionInfo, NativeExtension, PythonTemplate} from '../../../../tools/sdk';

import locale0 from './locales/zh-cn.json';
import locale1 from './locales/en.json';
import locale2 from './locales/zh-tw.json';
import locale3 from './locales/ko.json';

export const messages = {
    "zh-cn": locale0,
    en: locale1,
    "zh-tw": locale2,
    ko: locale3
} as const;

export const product = {name: 'product.name', supportedLocales: ['zh-cn', 'en', 'zh-tw', 'ko']} as const;

// 128 位全亮默认位图，对应 16x8 点阵控件的初始图案。
const DEFAULT_LED_MATRIX =
    "11111111111111111111111111111111" +
    "11111111111111111111111111111111" +
    "11111111111111111111111111111111" +
    "11111111111111111111111111111111";

export default class DotMatrixIoBlocks implements NativeExtension {
    constructor (private readonly context: ExtensionContext) {}

    // 仅允许 AiDoggy IO 端口适配，避免与其他主控的 IIC/DEV 点阵混用。
    private checkVariant (): void {
        if (this.context.variant !== 'hiwonder-dev-io-aidoggy') {
            throw new Error('output/dot-matrix-io: 未支持的主控适配 ' + this.context.variant);
        }
    }

    getInfo (): ExtensionInfo {
        this.checkVariant();
        const icon = this.context.asset('assets/dot.svg');
        return {
            id: 'display',
            name: this.context.t(product.name),
            color1: '#FF6347',
            color2: '#FF6347',
            color3: '#FF6347',
            blocks: [
                {
                    subCategory: this.context.t('group.dot_io')
                },
                {
                    opcode: 'aidoggy_matrixLed_brightness',
                    blockType: 'command',
                    text: this.context.t('block.aidoggy_matrixLed_brightness'),
                    blockIconURI: icon,
                    arguments: {
                        PORT: {
                            type: 'string',
                            defaultValue: this.context.defaultPort('aidoggy_matrixLed_brightness', 'PORT'),
                            menu: 'aidoggy_io_port',
                            literal: true
                        },
                        BRIGHT: {
                            type: 'slider8',
                            defaultValue: 8
                        }
                    }
                },
                {
                    opcode: 'aidoggy_matrixLed_show_num',
                    blockType: 'command',
                    text: this.context.t('block.aidoggy_matrixLed_show_num'),
                    blockIconURI: icon,
                    arguments: {
                        PORT: {
                            type: 'string',
                            defaultValue: this.context.defaultPort('aidoggy_matrixLed_show_num', 'PORT'),
                            menu: 'aidoggy_io_port',
                            literal: true
                        },
                        DATA: {
                            type: 'number',
                            defaultValue: 0
                        }
                    }
                },
                {
                    opcode: 'aidoggy_matrixLed_show_str',
                    blockType: 'command',
                    text: this.context.t('block.aidoggy_matrixLed_show_str'),
                    blockIconURI: icon,
                    arguments: {
                        PORT: {
                            type: 'string',
                            defaultValue: this.context.defaultPort('aidoggy_matrixLed_show_str', 'PORT'),
                            menu: 'aidoggy_io_port',
                            literal: true
                        },
                        XPOS: {
                            type: 'number',
                            defaultValue: 0
                        },
                        YPOS: {
                            type: 'number',
                            defaultValue: 0
                        },
                        STR: {
                            type: 'string',
                            defaultValue: 'Hi'
                        },
                        SCROLL: {
                            type: 'string',
                            defaultValue: 'False',
                            menu: 'scroll',
                            literal: true
                        }
                    }
                },
                {
                    opcode: 'aidoggy_matrixLed_pos_onoff',
                    blockType: 'command',
                    text: this.context.t('block.aidoggy_matrixLed_pos_onoff'),
                    blockIconURI: icon,
                    arguments: {
                        PORT: {
                            type: 'string',
                            defaultValue: this.context.defaultPort('aidoggy_matrixLed_pos_onoff', 'PORT'),
                            menu: 'aidoggy_io_port',
                            literal: true
                        },
                        XPOS: {
                            type: 'number',
                            defaultValue: 0
                        },
                        YPOS: {
                            type: 'number',
                            defaultValue: 0
                        },
                        LEDSTATUS: {
                            type: 'string',
                            defaultValue: '1',
                            menu: 'ledstatus',
                            literal: true
                        }
                    }
                },
                {
                    opcode: 'aidoggy_matrix_led',
                    blockType: 'command',
                    text: this.context.t('block.aidoggy_matrix_led'),
                    blockIconURI: icon,
                    arguments: {
                        PORT: {
                            type: 'string',
                            defaultValue: this.context.defaultPort('aidoggy_matrix_led', 'PORT'),
                            menu: 'aidoggy_io_port',
                            literal: true
                        },
                        MATRIX: {
                            type: 'led_matrix',
                            defaultValue: DEFAULT_LED_MATRIX
                        }
                    }
                },
                {
                    opcode: 'aidoggy_clear_matrix_led',
                    blockType: 'command',
                    text: this.context.t('block.aidoggy_clear_matrix_led'),
                    blockIconURI: icon,
                    arguments: {
                        PORT: {
                            type: 'string',
                            defaultValue: this.context.defaultPort('aidoggy_clear_matrix_led', 'PORT'),
                            menu: 'aidoggy_io_port',
                            literal: true
                        }
                    }
                }
            ],
            menus: {
                aidoggy_io_port: {
                    acceptReporters: false,
                    items: [
                        {text: 'E', value: '5'},
                        {text: 'F', value: '6'}
                    ]
                },
                scroll: {
                    acceptReporters: false,
                    items: [
                        {text: this.context.t('menu.scroll.no'), value: 'False'},
                        {text: this.context.t('menu.scroll.yes'), value: 'True'}
                    ]
                },
                ledstatus: {
                    acceptReporters: false,
                    items: [
                        {text: this.context.t('menu.ledstatus.on'), value: '1'},
                        {text: this.context.t('menu.ledstatus.off'), value: '0'}
                    ]
                }
            }
        };
    }

    // 按实际使用的 IO 端口实例化 DEV_LEDMatrix_IO，E/F 端口互不覆盖。
    getPython (): Record<string, PythonTemplate> {
        this.checkVariant();
        const imports = ['import Hiwonder_DEV'];
        const variables = ['ledMatrix_{PORT} = Hiwonder_DEV.DEV_LEDMatrix_IO(Hiwonder_DEV.Port({PORT}))'];
        return {
            aidoggy_matrixLed_brightness: {
                imports,
                variables,
                template: 'ledMatrix_{PORT}.setBrightness({BRIGHT})'
            },
            aidoggy_matrixLed_show_num: {
                imports,
                variables,
                template: 'ledMatrix_{PORT}.showNum({DATA})'
            },
            aidoggy_matrixLed_show_str: {
                imports,
                variables,
                template: 'ledMatrix_{PORT}.drawStr({XPOS},{YPOS},{STR},{SCROLL})'
            },
            aidoggy_matrixLed_pos_onoff: {
                imports,
                variables,
                template: 'ledMatrix_{PORT}.setLedOnOff({XPOS},{YPOS},{LEDSTATUS})'
            },
            aidoggy_matrix_led: {
                imports,
                variables,
                template: 'ledMatrix_{PORT}.drawBitMap(({MATRIX.bitmap}))'
            },
            aidoggy_clear_matrix_led: {
                imports,
                variables,
                template: 'ledMatrix_{PORT}.clear()'
            }
        };
    }
}
