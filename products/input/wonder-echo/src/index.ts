// WonderEcho 作者入口：四语菜单与显式语音初始化集中维护。
import type {ExtensionBlock, ExtensionContext, ExtensionInfo, NativeExtension, PythonTemplate} from '../../../../tools/sdk';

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

const PORT_MENUS: Record<string, {acceptReporters: boolean; items: Array<{text: string; value: string}>}> = {
    aiblocks_iicport: {
        acceptReporters: false,
        items: [
            {text: 'A', value: '1'},
            {text: 'B', value: '2'},
            {text: 'C', value: '3'},
            {text: 'D', value: '4'}
        ]
    },
    aimech_iicport: {
        acceptReporters: false,
        items: [
            {text: 'A', value: '1'},
            {text: 'B', value: '2'},
            {text: 'C', value: '3'},
            {text: 'D', value: '4'},
            {text: 'E', value: '5'},
            {text: 'J', value: '9'},
            {text: 'K', value: '10'}
        ]
    }
};

export default class WonderEchoBlocks implements NativeExtension {
    constructor (private readonly context: ExtensionContext) {}

    private checkVariant (): void {
        if (!['hiwonder-dev-port', 'hiwonder-dev-onboard', 'hiwonder-iic'].includes(this.context.variant)) {
            throw new Error('input/wonder-echo: 未支持的主控适配 ' + this.context.variant);
        }
    }

    getInfo (): ExtensionInfo {
        this.checkVariant();
        const onboard = this.context.variant === 'hiwonder-dev-onboard';
        const board = this.context.variant === 'hiwonder-iic';
        const {opcode} = board ? {opcode: 'aiblocks_wonderecho_init'} : {opcode: 'aimech_wonderecho_init'};
        const menu = board ? 'aiblocks_iicport' : 'aimech_iicport';
        return {
            id: "sensor",
            name: this.context.t(product.name),
            color1: "#7B68EE",
            color2: "#7B68EE",
            color3: "#7B68EE",
            menus: {
                [menu]: PORT_MENUS[menu],
                mechdog_speech_cmd_word: {
                    acceptReporters: false,
                    items: [
                        {
                            text: this.context.t('menu.mechdog_speech_cmd_word.1'),
                            value: "1"
                        },
                        {
                            text: this.context.t('menu.mechdog_speech_cmd_word.2'),
                            value: "2"
                        },
                        {
                            text: this.context.t('menu.mechdog_speech_cmd_word.3'),
                            value: "3"
                        },
                        {
                            text: this.context.t('menu.mechdog_speech_cmd_word.4'),
                            value: "4"
                        },
                        {
                            text: this.context.t('menu.mechdog_speech_cmd_word.5'),
                            value: "5"
                        },
                        {
                            text: this.context.t('menu.mechdog_speech_cmd_word.6'),
                            value: "6"
                        },
                        {
                            text: this.context.t('menu.mechdog_speech_cmd_word.7'),
                            value: "7"
                        },
                        {
                            text: this.context.t('menu.mechdog_speech_cmd_word.8'),
                            value: "8"
                        },
                        {
                            text: this.context.t('menu.mechdog_speech_cmd_word.9'),
                            value: "9"
                        },
                        {
                            text: this.context.t('menu.mechdog_speech_cmd_word.0xd'),
                            value: "0xd"
                        },
                        {
                            text: this.context.t('menu.mechdog_speech_cmd_word.0xe'),
                            value: "0xe"
                        },
                        {
                            text: this.context.t('menu.mechdog_speech_cmd_word.0x12'),
                            value: "0x12"
                        },
                        {
                            text: this.context.t('menu.mechdog_speech_cmd_word.0x13'),
                            value: "0x13"
                        },
                        {
                            text: this.context.t('menu.mechdog_speech_cmd_word.0x14'),
                            value: "0x14"
                        },
                        {
                            text: this.context.t('menu.mechdog_speech_cmd_word.0x15'),
                            value: "0x15"
                        },
                        {
                            text: this.context.t('menu.mechdog_speech_cmd_word.0x16'),
                            value: "0x16"
                        },
                        {
                            text: this.context.t('menu.mechdog_speech_cmd_word.0x17'),
                            value: "0x17"
                        },
                        {
                            text: this.context.t('menu.mechdog_speech_cmd_word.0x18'),
                            value: "0x18"
                        },
                        {
                            text: this.context.t('menu.mechdog_speech_cmd_word.0x19'),
                            value: "0x19"
                        },
                        {
                            text: this.context.t('menu.mechdog_speech_cmd_word.0x1A'),
                            value: "0x1A"
                        },
                        {
                            text: this.context.t('menu.mechdog_speech_cmd_word.0x1B'),
                            value: "0x1B"
                        },
                        {
                            text: this.context.t('menu.mechdog_speech_cmd_word.0x1C'),
                            value: "0x1C"
                        },
                        {
                            text: this.context.t('menu.mechdog_speech_cmd_word.0x62'),
                            value: "0x62"
                        }
                    ]
                },
                mechdog_speech_play_word: {
                    acceptReporters: false,
                    items: [
                        {
                            text: this.context.t('menu.mechdog_speech_play_word.1'),
                            value: "1"
                        },
                        {
                            text: this.context.t('menu.mechdog_speech_play_word.2'),
                            value: "2"
                        },
                        {
                            text: this.context.t('menu.mechdog_speech_play_word.3'),
                            value: "3"
                        },
                        {
                            text: this.context.t('menu.mechdog_speech_play_word.4'),
                            value: "4"
                        },
                        {
                            text: this.context.t('menu.mechdog_speech_play_word.5'),
                            value: "5"
                        },
                        {
                            text: this.context.t('menu.mechdog_speech_play_word.6'),
                            value: "6"
                        },
                        {
                            text: this.context.t('menu.mechdog_speech_play_word.7'),
                            value: "7"
                        },
                        {
                            text: this.context.t('menu.mechdog_speech_play_word.8'),
                            value: "8"
                        },
                        {
                            text: this.context.t('menu.mechdog_speech_play_word.9'),
                            value: "9"
                        },
                        {
                            text: this.context.t('menu.mechdog_speech_play_word.0xA'),
                            value: "0xA"
                        },
                        {
                            text: this.context.t('menu.mechdog_speech_play_word.0xB'),
                            value: "0xB"
                        },
                        {
                            text: this.context.t('menu.mechdog_speech_play_word.0xC'),
                            value: "0xC"
                        },
                        {
                            text: this.context.t('menu.mechdog_speech_play_word.0xD'),
                            value: "0xD"
                        },
                        {
                            text: this.context.t('menu.mechdog_speech_play_word.0xE'),
                            value: "0xE"
                        },
                        {
                            text: this.context.t('menu.mechdog_speech_play_word.0xF'),
                            value: "0xF"
                        },
                        {
                            text: this.context.t('menu.mechdog_speech_play_word.0x10'),
                            value: "0x10"
                        },
                        {
                            text: this.context.t('menu.mechdog_speech_play_word.0x11'),
                            value: "0x11"
                        },
                        {
                            text: this.context.t('menu.mechdog_speech_play_word.0x12'),
                            value: "0x12"
                        }
                    ]
                },
                mechdog_word: {
                    acceptReporters: false,
                    items: [
                        {
                            text: this.context.t('menu.mechdog_word.1'),
                            value: "1"
                        },
                        {
                            text: this.context.t('menu.mechdog_word.2'),
                            value: "2"
                        },
                        {
                            text: this.context.t('menu.mechdog_word.3'),
                            value: "3"
                        },
                        {
                            text: this.context.t('menu.mechdog_word.4'),
                            value: "4"
                        },
                        {
                            text: this.context.t('menu.mechdog_word.5'),
                            value: "5"
                        },
                        {
                            text: this.context.t('menu.mechdog_word.6'),
                            value: "6"
                        },
                        {
                            text: this.context.t('menu.mechdog_word.7'),
                            value: "7"
                        },
                        {
                            text: this.context.t('menu.mechdog_word.8'),
                            value: "8"
                        },
                        {
                            text: this.context.t('menu.mechdog_word.9'),
                            value: "9"
                        },
                        {
                            text: this.context.t('menu.mechdog_word.0xA'),
                            value: "0xA"
                        },
                        {
                            text: this.context.t('menu.mechdog_word.0xB'),
                            value: "0xB"
                        },
                        {
                            text: this.context.t('menu.mechdog_word.0xC'),
                            value: "0xC"
                        },
                        {
                            text: this.context.t('menu.mechdog_word.0xD'),
                            value: "0xD"
                        },
                        {
                            text: this.context.t('menu.mechdog_word.0xE'),
                            value: "0xE"
                        },
                        {
                            text: this.context.t('menu.mechdog_word.0xF'),
                            value: "0xF"
                        },
                        {
                            text: this.context.t('menu.mechdog_word.0x10'),
                            value: "0x10"
                        },
                        {
                            text: this.context.t('menu.mechdog_word.0x11'),
                            value: "0x11"
                        },
                        {
                            text: this.context.t('menu.mechdog_word.0x12'),
                            value: "0x12"
                        },
                        {
                            text: this.context.t('menu.mechdog_word.0x13'),
                            value: "0x13"
                        },
                        {
                            text: this.context.t('menu.mechdog_word.0x14'),
                            value: "0x14"
                        },
                        {
                            text: this.context.t('menu.mechdog_word.0x15'),
                            value: "0x15"
                        },
                        {
                            text: this.context.t('menu.mechdog_word.0x16'),
                            value: "0x16"
                        },
                        {
                            text: this.context.t('menu.mechdog_word.0x17'),
                            value: "0x17"
                        },
                        {
                            text: this.context.t('menu.mechdog_word.0x18'),
                            value: "0x18"
                        },
                        {
                            text: this.context.t('menu.mechdog_word.0x19'),
                            value: "0x19"
                        },
                        {
                            text: this.context.t('menu.mechdog_word.0x1A'),
                            value: "0x1A"
                        },
                        {
                            text: this.context.t('menu.mechdog_word.0x1B'),
                            value: "0x1B"
                        },
                        {
                            text: this.context.t('menu.mechdog_word.0x1C'),
                            value: "0x1C"
                        },
                        {
                            text: this.context.t('menu.mechdog_word.0x1D'),
                            value: "0x1D"
                        },
                        {
                            text: this.context.t('menu.mechdog_word.0x1E'),
                            value: "0x1E"
                        },
                        {
                            text: this.context.t('menu.mechdog_word.0x1F'),
                            value: "0x1F"
                        },
                        {
                            text: this.context.t('menu.mechdog_word.0x20'),
                            value: "0x20"
                        },
                        {
                            text: this.context.t('menu.mechdog_word.0x21'),
                            value: "0x21"
                        },
                        {
                            text: this.context.t('menu.mechdog_word.0x22'),
                            value: "0x22"
                        },
                        {
                            text: this.context.t('menu.mechdog_word.0x23'),
                            value: "0x23"
                        },
                        {
                            text: this.context.t('menu.mechdog_word.0x24'),
                            value: "0x24"
                        },
                        {
                            text: this.context.t('menu.mechdog_word.0x25'),
                            value: "0x25"
                        },
                        {
                            text: this.context.t('menu.mechdog_word.0x26'),
                            value: "0x26"
                        },
                        {
                            text: this.context.t('menu.mechdog_word.0x27'),
                            value: "0x27"
                        },
                        {
                            text: this.context.t('menu.mechdog_word.0x28'),
                            value: "0x28"
                        },
                        {
                            text: this.context.t('menu.mechdog_word.0x29'),
                            value: "0x29"
                        },
                        {
                            text: this.context.t('menu.mechdog_word.0x2A'),
                            value: "0x2A"
                        },
                        {
                            text: this.context.t('menu.mechdog_word.0x2B'),
                            value: "0x2B"
                        },
                        {
                            text: this.context.t('menu.mechdog_word.0x62'),
                            value: "0x62"
                        },
                        {
                            text: this.context.t('menu.mechdog_word.0x63'),
                            value: "0x63"
                        },
                        {
                            text: this.context.t('menu.mechdog_word.0x64'),
                            value: "0x64"
                        },
                        {
                            text: this.context.t('menu.mechdog_word.0x65'),
                            value: "0x65"
                        },
                        {
                            text: this.context.t('menu.mechdog_word.0x66'),
                            value: "0x66"
                        },
                        {
                            text: this.context.t('menu.mechdog_word.0x67'),
                            value: "0x67"
                        },
                        {
                            text: this.context.t('menu.mechdog_word.0x68'),
                            value: "0x68"
                        },
                        {
                            text: this.context.t('menu.mechdog_word.0x69'),
                            value: "0x69"
                        },
                        {
                            text: this.context.t('menu.mechdog_word.0x6A'),
                            value: "0x6A"
                        },
                        {
                            text: this.context.t('menu.mechdog_word.0x6B'),
                            value: "0x6B"
                        },
                        {
                            text: this.context.t('menu.mechdog_word.0x6C'),
                            value: "0x6C"
                        },
                        {
                            text: this.context.t('menu.mechdog_word.0x6D'),
                            value: "0x6D"
                        },
                        {
                            text: this.context.t('menu.mechdog_word.0x6E'),
                            value: "0x6E"
                        },
                        {
                            text: this.context.t('menu.mechdog_word.0x6F'),
                            value: "0x6F"
                        },
                        {
                            text: this.context.t('menu.mechdog_word.0x71'),
                            value: "0x71"
                        },
                        {
                            text: this.context.t('menu.mechdog_word.0x72'),
                            value: "0x72"
                        },
                        {
                            text: this.context.t('menu.mechdog_word.0x73'),
                            value: "0x73"
                        },
                        {
                            text: this.context.t('menu.mechdog_word.0x74'),
                            value: "0x74"
                        },
                        {
                            text: this.context.t('menu.mechdog_word.0x75'),
                            value: "0x75"
                        },
                        {
                            text: this.context.t('menu.mechdog_word.0x76'),
                            value: "0x76"
                        },
                        {
                            text: this.context.t('menu.mechdog_word.0x77'),
                            value: "0x77"
                        },
                        {
                            text: this.context.t('menu.mechdog_word.0x78'),
                            value: "0x78"
                        },
                        {
                            text: this.context.t('menu.mechdog_word.0x79'),
                            value: "0x79"
                        },
                        {
                            text: this.context.t('menu.mechdog_word.0x7A'),
                            value: "0x7A"
                        },
                        {
                            text: this.context.t('menu.mechdog_word.0x7B'),
                            value: "0x7B"
                        },
                        {
                            text: this.context.t('menu.mechdog_word.0x7C'),
                            value: "0x7C"
                        }
                    ]
                }
            },
            blocks: [
                {
                    subCategory: this.context.t(product.name)
                },
                ...(onboard ? [{
                    opcode: "minihexa_wonderecho_init",
                    blockType: "command",
                    text: this.context.t('block.minihexa_wonderecho_init'),
                    blockIconURI: this.context.asset('assets/asr.svg'),
                    arguments: {}
                } satisfies ExtensionBlock] : []),
                {
                    opcode,
                    ...(onboard ? {hideFromPalette: true} : {}),
                    blockType: "command",
                    text: this.context.t('block.aimech_wonderecho_init'),
                    blockIconURI: this.context.asset('assets/asr.svg'),
                    arguments: {
                        PORT: {
                            type: "string",
                            defaultValue: this.context.defaultPort(opcode, 'PORT'),
                            menu,
                            literal: true
                        }
                    }
                },
                {
                    opcode: "wonderecho_get_results",
                    blockType: "command",
                    text: this.context.t('block.wonderecho_get_results'),
                    blockIconURI: this.context.asset('assets/asr.svg'),
                    arguments: {}
                },
                {
                    opcode: "wonderecho_results",
                    blockType: "Boolean",
                    disableMonitor: true,
                    text: this.context.t('block.wonderecho_results'),
                    blockIconURI: this.context.asset('assets/asr.svg'),
                    arguments: {
                        WORD: {
                            type: "string",
                            defaultValue: "1",
                            menu: "mechdog_word",
                            literal: true
                        }
                    }
                },
                {
                    opcode: "wonderecho_get_result_num",
                    blockType: "reporter",
                    disableMonitor: true,
                    text: this.context.t('block.wonderecho_get_result_num'),
                    blockIconURI: this.context.asset('assets/asr.svg'),
                    arguments: {}
                },
                {blockType: 'separator'},
                {
                    opcode: "wonderecho_speech_cmd",
                    blockType: "command",
                    text: this.context.t('block.wonderecho_speech_cmd'),
                    blockIconURI: this.context.asset('assets/asr.svg'),
                    arguments: {
                        WORD: {
                            type: "string",
                            defaultValue: "1",
                            menu: "mechdog_speech_cmd_word",
                            literal: true
                        }
                    }
                },
                {
                    opcode: "wonderecho_speech_cmd_number",
                    blockType: "command",
                    text: this.context.t('block.wonderecho_speech_cmd_number'),
                    blockIconURI: this.context.asset('assets/asr.svg'),
                    arguments: {
                        NUM: {
                            type: "number",
                            defaultValue: 1
                        }
                    }
                },
                {blockType: 'separator'},
                {
                    opcode: "wonderecho_speech_play",
                    blockType: "command",
                    text: this.context.t('block.wonderecho_speech_play'),
                    blockIconURI: this.context.asset('assets/asr.svg'),
                    arguments: {
                        WORD: {
                            type: "string",
                            defaultValue: "1",
                            menu: "mechdog_speech_play_word",
                            literal: true
                        }
                    }
                },
                {
                    opcode: "wonderecho_speech_play_number",
                    blockType: "command",
                    text: this.context.t('block.wonderecho_speech_play_number'),
                    blockIconURI: this.context.asset('assets/asr.svg'),
                    arguments: {
                        NUM: {
                            type: "number",
                            defaultValue: 1
                        }
                    }
                }
            ]
        };
    }

    // 仅初始化积木创建 asr2；ASR_CMDMAND 是设备 API 的原始常量名。
    getPython (): Record<string, PythonTemplate> {
        this.checkVariant();
        const templates: Record<string, PythonTemplate> = {
            aimech_wonderecho_init: {
                template: "",
                imports: [
                    "import Hiwonder_DEV"
                ],
                variables: [
                    "asr2 = Hiwonder_DEV.DEV_ASR(Hiwonder_DEV.Port({PORT}))"
                ]
            },
            wonderecho_get_results: {
                template: "wonderecho_result = asr2.getResult()"
            },
            wonderecho_results: {
                template: "(wonderecho_result == {WORD})"
            },
            wonderecho_get_result_num: {
                template: "wonderecho_result"
            },
            wonderecho_speech_cmd: {
                template: "asr2.speak(asr2.ASR_CMDMAND, {WORD})"
            },
            wonderecho_speech_cmd_number: {
                template: "asr2.speak(asr2.ASR_CMDMAND, {NUM})"
            },
            wonderecho_speech_play: {
                template: "asr2.speak(asr2.ASR_ANNOUNCER, {WORD})"
            },
            wonderecho_speech_play_number: {
                template: "asr2.speak(asr2.ASR_ANNOUNCER, {NUM})"
            }
        };
        // 板端沿用asr2对象与共享读取规则，仅初始化使用IIC的asr_module。
        if (this.context.variant === 'hiwonder-iic') {
            templates.aiblocks_wonderecho_init = {
                template: '', imports: ['import Hiwonder_IIC'],
                variables: ['iic = Hiwonder_IIC.IIC()', 'asr2 = Hiwonder_IIC.asr_module(iic,{PORT})']
            };
            delete templates.aimech_wonderecho_init;
        }
        if (this.context.variant === 'hiwonder-dev-onboard') {
            templates.aimech_wonderecho_init.variables = ["asr2 = Hiwonder_DEV.DEV_ASR()"];
            templates.minihexa_wonderecho_init = templates.aimech_wonderecho_init;
        }
        return templates;
    }
}
