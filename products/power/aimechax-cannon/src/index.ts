// AiMecha X 炮台作者入口：集中维护积木、菜单、四语文案与按需 Python 依赖。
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

export default class AimechaxCannonBlocks implements NativeExtension {
    constructor (private readonly context: ExtensionContext) {}

    // 仅允许 AiMecha X 主控适配加载本配件积木。
    private checkVariant (): void {
        if (this.context.variant !== 'aimechax') {
            throw new Error('power/aimechax-cannon: 未支持的主控适配 ' + this.context.variant);
        }
    }

    getInfo (): ExtensionInfo {
        this.checkVariant();
        return {
            id: 'actuator',
            name: this.context.t(product.name),
            color1: '#2D87C9',
            color2: '#2D87C9',
            color3: '#2D87C9',
            menus: {
                aimechax_fire: {
                    acceptReporters: false,
                    items: [
                        {
                            text: this.context.t('menu.fire'),
                            value: '1000'
                        },
                        {
                            text: this.context.t('menu.stop_fire'),
                            value: '500'
                        }
                    ]
                }
            },
            blocks: [
                {
                    subCategory: this.context.t(product.name)
                },
                {
                    opcode: 'aimechax_cannon_lift',
                    blockType: 'command',
                    text: this.context.t('block.aimechax_cannon_lift'),
                    arguments: {
                        VALUE: {
                            type: 'slider1000',
                            defaultValue: 500
                        },
                        DURATION: {
                            type: 'number',
                            defaultValue: 1000
                        }
                    }
                },
                {
                    opcode: 'aimechax_cannon_fire',
                    blockType: 'command',
                    text: this.context.t('block.aimechax_cannon_fire'),
                    arguments: {
                        ACTION: {
                            type: 'string',
                            menu: 'aimechax_fire',
                            defaultValue: '1000',
                            literal: true
                        }
                    }
                }
            ]
        };
    }

    // 升降固定控制 3 号舵机；发射固定控制 4 号舵机，由菜单实际值选择 1000 或默认停止 500。
    getPython (): Record<string, PythonTemplate> {
        this.checkVariant();
        return {
            aimechax_cannon_lift: {
                imports: ['import Hiwonder'],
                variables: ['busservos = Hiwonder.BusServo()'],
                template: 'busservos.run(3,min(1000, max(0, int({VALUE}))),{DURATION})'
            },
            aimechax_cannon_fire: {
                imports: ['import Hiwonder'],
                variables: ['busservos = Hiwonder.BusServo()'],
                template: 'busservos.run(4,500,10)',
                templateSelector: {
                    argument: 'ACTION',
                    cases: {
                        '1000': 'busservos.run(4,1000,10)'
                    }
                }
            }
        };
    }
}
