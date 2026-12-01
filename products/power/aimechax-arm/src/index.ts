// AiMecha X 机械臂作者入口：集中维护积木、四语文案与按需 Python 依赖。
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

export default class AimechaxArmBlocks implements NativeExtension {
    constructor (private readonly context: ExtensionContext) {}

    // 仅允许 AiMecha X 主控适配加载本配件积木。
    private checkVariant (): void {
        if (this.context.variant !== 'aimechax') {
            throw new Error('power/aimechax-arm: 未支持的主控适配 ' + this.context.variant);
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
            blocks: [
                {
                    subCategory: this.context.t(product.name)
                },
                {
                    opcode: 'aimechax_arm_lift',
                    blockType: 'command',
                    text: this.context.t('block.aimechax_arm_lift'),
                    blockIconURI: this.context.asset('assets/claw.svg'),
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
                    opcode: 'aimechax_arm_claw',
                    blockType: 'command',
                    text: this.context.t('block.aimechax_arm_claw'),
                    blockIconURI: this.context.asset('assets/claw.svg'),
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
                }
            ]
        };
    }

    // 升降固定控制 2 号总线舵机，机械爪固定控制 1 号总线舵机；统一限幅在 [0, 1000]。
    getPython (): Record<string, PythonTemplate> {
        this.checkVariant();
        return {
            aimechax_arm_lift: {
                imports: ['import Hiwonder'],
                variables: ['busservos = Hiwonder.BusServo()'],
                template: 'busservos.run(2,min(1000, max(0, int({VALUE}))),{DURATION})'
            },
            aimechax_arm_claw: {
                imports: ['import Hiwonder'],
                variables: ['busservos = Hiwonder.BusServo()'],
                template: 'busservos.run(1,min(1000, max(0, int({VALUE}))),{DURATION})'
            }
        };
    }
}
