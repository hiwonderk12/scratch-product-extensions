// 头环通信作者入口：维护头环初始化与专注度判断积木、集中四语及 Python 规则。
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

export default class HeadbandBlocks implements NativeExtension {
    constructor (private readonly context: ExtensionContext) {}

    private checkVariant (): void {
        if (this.context.variant !== 'headband') {
            throw new Error('communication/headband: 未支持的主控适配 ' + this.context.variant);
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
                headbandstatus: {
                    acceptReporters: false,
                    items: [
                        {
                            text: this.context.t('menu.low'),
                            value: '1'
                        },
                        {
                            text: this.context.t('menu.medium'),
                            value: '2'
                        },
                        {
                            text: this.context.t('menu.high'),
                            value: '3'
                        }
                    ]
                }
            },
            blocks: [
                {
                    subCategory: this.context.t('group.headband')
                },
                {
                    opcode: 'headband_init',
                    blockType: 'command',
                    text: this.context.t('block.headband_init'),
                    arguments: {}
                },
                {
                    opcode: 'headband_status',
                    blockType: 'Boolean',
                    disableMonitor: true,
                    text: this.context.t('block.headband_status'),
                    arguments: {
                        STATUS: {
                            type: 'string',
                            defaultValue: '1',
                            menu: 'headbandstatus',
                            literal: true
                        }
                    }
                }
            ]
        };
    }

    // 仅初始化积木创建全局 headband 对象（固定 115200 波特率）；读取积木不隐式初始化。
    getPython (): Record<string, PythonTemplate> {
        this.checkVariant();
        return {
            headband_init: {
                template: '',
                imports: [
                    'import Hiwonder'
                ],
                variables: [
                    'headband = Hiwonder.HEADBAND(115200)'
                ]
            },
            headband_status: {
                template: 'headband.concentration_level({STATUS})'
            }
        };
    }
}
