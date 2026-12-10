// IIC 转 PWM 作者入口：端口、控件与生成规则由单类声明。

class IicPwmBlocks {
    constructor (context) {
        this.context = context;
    }

    usesIicDriver () {
        if (this.context.variant === 'hiwonder-iic') return true;
        if (this.context.variant === 'hiwonder-dev-port') return false;
        throw new Error('power/iic-pwm: 未支持的主控适配 ' + this.context.variant);
    }

    getInfo () {
        const usesIic = this.usesIicDriver();
        const portMenu = usesIic ? 'aiblocks_iicport' : 'aimech_iicport';
        const initOpcode = usesIic ? 'aiblocks_iicpwm_init' : 'aimecha_iicpwm_init';
        return {
            id: "actuator",
            name: this.context.name,
            color1: "#2D87C9",
            color2: "#2D87C9",
            color3: "#2D87C9",
            menus: {
                [portMenu]: this.context.portMenu('IIC'),
                iic_pwm_port: {
                    acceptReporters: false,
                    items: [
                        {text: '1', value: '1'},
                        {text: '2', value: '2'}
                    ]
                }
            },
            blocks: [
                {
                    subCategory: this.context.name
                },
                usesIic ? {
                    opcode: "aiblocks_iicpwm_init",
                    blockType: "command",
                    text: this.context.t('block.aimecha_iicpwm_init'),
                    arguments: {
                        PORT: {
                            type: "string",
                            defaultValue: this.context.defaultPort(initOpcode, 'PORT'),
                            menu: portMenu,
                            literal: true
                        }
                    }
                } : {
                    opcode: "aimecha_iicpwm_init",
                    blockType: "command",
                    text: this.context.t('block.aimecha_iicpwm_init'),
                    arguments: {
                        PORT: {
                            type: "string",
                            defaultValue: this.context.defaultPort(initOpcode, 'PORT'),
                            menu: portMenu,
                            literal: true
                        }
                    }
                },
                {
                    opcode: "iicpwm_set_pos",
                    blockType: "command",
                    text: this.context.t('block.iicpwm_set_pos'),
                    arguments: {
                        NUM: {
                            type: "string",
                            defaultValue: "1",
                            menu: "iic_pwm_port",
                            literal: true
                        },
                        ANGLE: {
                            type: "slider180z",
                            defaultValue: 90
                        },
                        TIME: {
                            type: "number",
                            defaultValue: 500
                        }
                    }
                },
                {
                    opcode: "iicpwm_set_speed",
                    blockType: "command",
                    text: this.context.t('block.iicpwm_set_speed'),
                    arguments: {
                        NUM: {
                            type: "string",
                            defaultValue: "1",
                            menu: "iic_pwm_port",
                            literal: true
                        },
                        SPEED: {
                            type: "slider100",
                            defaultValue: 0
                        }
                    }
                }
            ]
        };
    }

    // 仅初始化积木声明驱动对象，后续控制不自动补初始化。
    getPython () {
        const usesIic = this.usesIicDriver();
        return {
            ...(usesIic ? {
                aiblocks_iicpwm_init: {
                    template: "",
                    imports: [
                        "import Hiwonder_IIC"
                    ],
                    variables: [
                        "iic = Hiwonder_IIC.IIC()",
                        "iicpwm = Hiwonder_IIC.DEV_PWMModule(iic,{PORT})"
                    ]
                }
            } : {
                aimecha_iicpwm_init: {
                    template: "",
                    imports: [
                        "import Hiwonder_DEV"
                    ],
                    variables: [
                        "iicpwm = Hiwonder_DEV.DEV_PWMModule(Hiwonder_DEV.Port({PORT}))"
                    ]
                }
            }),
            iicpwm_set_pos: {
                template: "iicpwm.set_angle({NUM},{ANGLE},{TIME},180)"
            },
            iicpwm_set_speed: {
                template: "iicpwm.set_speed({NUM},{SPEED})"
            }
        };
    }
}

module.exports = IicPwmBlocks;
