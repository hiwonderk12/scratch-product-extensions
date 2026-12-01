// 360°积木电机：只在 AIBlocksBoard 上声明直控通道，四语和 Python 共用一个产品类。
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

export default class Motor360Blocks implements NativeExtension {
    constructor (private readonly context: ExtensionContext) {}

    // 仅允许 AIBlocksBoard 直控适配，避免在未支持主控上静默生成错误接口。
    private checkVariant (): void {
        if (this.context.variant !== 'hiwonder-direct') throw new Error('power/motor-360: 未支持的主控适配 ' + this.context.variant);
    }

    // 菜单值保留旧工程协议；S1-S4 为板载直控通道，不读取机器人 IIC 端口表。
    getInfo (): ExtensionInfo {
        this.checkVariant();
        return {
            id: "actuator",
            name: this.context.t(product.name),
            color1: "#2D87C9",
            color2: "#2D87C9",
            color3: "#2D87C9",
            blocks: [
                {
                    subCategory: this.context.t('group.motor')
                },
                {
                    opcode: "set_servo_motor_speed",
                    text: this.context.t('block.set_servo_motor_speed'),
                    blockType: "command",
                    arguments: {
                        SERVO: {
                            type: "string",
                            menu: "servos",
                            defaultValue: "1",
                            literal: true
                        },
                        SPEED: {
                            type: "slider",
                            defaultValue: 80
                        },
                        ORIENTION: {
                            type: "string",
                            menu: "oriention3",
                            defaultValue: "1",
                            literal: true
                        }
                    },
                    blockIconURI: this.context.asset('assets/motor.svg')
                },
                {
                    opcode: "set_servo_motor_speed_arg",
                    text: this.context.t('block.set_servo_motor_speed_arg'),
                    blockType: "command",
                    arguments: {
                        SERVO: {
                            type: "string",
                            menu: "servos",
                            defaultValue: "1",
                            literal: true
                        },
                        SPEED: {
                            type: "slider100",
                            defaultValue: 80
                        }
                    },
                    blockIconURI: this.context.asset('assets/motor.svg')
                },
                {
                    opcode: "set_servo_motor_stop",
                    text: this.context.t('block.set_servo_motor_stop'),
                    blockType: "command",
                    arguments: {
                        SERVO: {
                            type: "string",
                            menu: "servos",
                            defaultValue: "1",
                            literal: true
                        }
                    },
                    blockIconURI: this.context.asset('assets/motor.svg')
                }
            ],
            menus: {
                servos: {
                    acceptReporters: false,
                    items: [
                        {
                            text: "S1",
                            value: "1"
                        },
                        {
                            text: "S2",
                            value: "2"
                        },
                        {
                            text: "S3",
                            value: "3"
                        },
                        {
                            text: "S4",
                            value: "4"
                        }
                    ]
                },
                oriention3: {
                    acceptReporters: false,
                    items: [
                        {
                            text: this.context.t('menu.oriention3.0'),
                            value: "1"
                        },
                        {
                            text: this.context.t('menu.oriention3.1'),
                            value: "-1"
                        }
                    ]
                }
            }
        };
    }

    // 入口由主板提供 import；按所用通道收集对象与归零 setup，生成器负责去重。
    getPython (): Record<string, PythonTemplate> {
        this.checkVariant();
        return {
            set_servo_motor_speed: {
                variables: [
                    "servos = Hiwonder.Servos_Controller()"
                ],
                setups: [
                    "servos.set_speed({SERVO}, 0)"
                ],
                template: "servos.set_speed({SERVO},{SPEED} * {ORIENTION})"
            },
            set_servo_motor_speed_arg: {
                variables: [
                    "servos = Hiwonder.Servos_Controller()"
                ],
                setups: [
                    "servos.set_speed({SERVO}, 0)"
                ],
                template: "servos.set_speed({SERVO},{SPEED})"
            },
            set_servo_motor_stop: {
                variables: [
                    "servos = Hiwonder.Servos_Controller()"
                ],
                template: "servos.set_speed({SERVO},0)"
            }
        };
    }
}
