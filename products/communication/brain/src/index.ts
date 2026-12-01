// 脑控通信作者入口：维护脑控初始化与方向指令判断积木、集中四语及 Python 规则。
import type {ExtensionContext, ExtensionInfo, NativeExtension, PythonTemplate} from '../../../../tools/sdk';

import locale0 from './locales/zh-cn.json';
import locale1 from './locales/en.json';
import locale2 from './locales/zh-tw.json';
import locale3 from './locales/ko.json';

export const messages = {
    'zh-cn': locale0,
    en: locale1,
    'zh-tw': locale2,
    ko: locale3
} as const;

export const product = {
    name: 'product.name',
    supportedLocales: ['zh-cn', 'en', 'zh-tw', 'ko']
} as const;

export default class BrainBlocks implements NativeExtension {
    constructor (private readonly context: ExtensionContext) {}

    private checkVariant (): void {
        if (this.context.variant !== 'brain') {
            throw new Error('communication/brain: 未支持的主控适配 ' + this.context.variant);
        }
    }

    getInfo (): ExtensionInfo {
        this.checkVariant();
        return {
            id: 'communication',
            name: this.context.t(product.name),
            color1: '#EE799F',
            color2: '#EE799F',
            color3: '#EE799F',
            menus: {
                headbandoriention: {
                    acceptReporters: false,
                    items: [
                        {
                            text: this.context.t('menu.up'),
                            value: '1'
                        },
                        {
                            text: this.context.t('menu.down'),
                            value: '2'
                        },
                        {
                            text: this.context.t('menu.left'),
                            value: '3'
                        },
                        {
                            text: this.context.t('menu.right'),
                            value: '4'
                        },
                        {
                            text: this.context.t('menu.launch'),
                            value: '5'
                        },
                        {
                            text: this.context.t('menu.stop'),
                            value: '6'
                        }
                    ]
                }
            },
            blocks: [
                {
                    subCategory: this.context.t('group.brain')
                },
                {
                    opcode: 'brain_init',
                    blockType: 'command',
                    text: this.context.t('block.brain_init'),
                    arguments: {
                        VALUE: {
                            type: 'number',
                            defaultValue: 9600
                        }
                    }
                },
                {
                    opcode: 'brain_oriention',
                    blockType: 'Boolean',
                    disableMonitor: true,
                    text: this.context.t('block.brain_oriention'),
                    arguments: {
                        ORIENTION: {
                            type: 'string',
                            defaultValue: '1',
                            menu: 'headbandoriention',
                            literal: true
                        }
                    }
                }
            ]
        };
    }

    // 仅初始化积木按波特率创建 headband 对象（沿用 1.4.0 Hiwonder.HEADBAND 接口）；指令读取不隐式初始化。
    getPython (): Record<string, PythonTemplate> {
        this.checkVariant();
        return {
            brain_init: {
                template: '',
                imports: [
                    'import Hiwonder'
                ],
                variables: [
                    'headband = Hiwonder.HEADBAND({VALUE})'
                ]
            },
            brain_oriention: {
                template: "headband.read_data() == b'{ORIENTION}'"
            }
        };
    }
}
