// 本模块在同一入口维护积木、菜单、集中四语和 Python 生成规则。

class LedUltrasonicBlocks {
    constructor (context) {
        this.context = context;
    }

    // 驱动由库配置选择；拒绝未知适配，避免仅更换端口却调用错误 SDK。
    checkAdapter () {
        if (!['hiwonder-dev-port', 'hiwonder-dev-port-aidoggy', 'hiwonder-dev-onboard', 'hiwonder-iic'].includes(this.context.variant)) {
            throw new Error('input/led-ultrasonic: 未知适配 ' + this.context.variant);
        }
    }

    getInfo () {
        this.checkAdapter();
        const onboard = this.context.variant === 'hiwonder-dev-onboard';
        const board = this.context.variant === 'hiwonder-iic';
        const {opcode} = board ? {opcode: 'aiblocksboard_led_ultrasonic_init'} : {opcode: 'aimech_led_ultrasonic_init'};
        const portMenu = board ? 'aiblocks_iicport' :
            this.context.variant === 'hiwonder-dev-port-aidoggy' ? 'aidoggy_iicport' : 'aimech_iicport';
        return {
            id: "sensor",
            name: this.context.name,
            color1: "#7B68EE",
            color2: "#7B68EE",
            color3: "#7B68EE",
            menus: {
                [portMenu]: (this.context.hasPorts ? this.context.portMenu() : {acceptReporters: false, items: [{text: 'A', value: '1'}]}),
                ...(portMenu === 'aidoggy_iicport' ? {aimech_iicport: (this.context.ports('IIC').length ? this.context.portMenu('IIC') : {acceptReporters: false, items: [{text: 'A', value: '1'}]})} : {}),
                num: {
                    items: [
                        {
                            text: "1",
                            value: "1"
                        },
                        {
                            text: "2",
                            value: "2"
                        }
                    ],
                    acceptReporters: false
                },
                nums: {
                    items: [
                        {
                            text: this.context.t('menu.nums.0'),
                            value: "0"
                        },
                        {
                            text: "1",
                            value: "1"
                        },
                        {
                            text: "2",
                            value: "2"
                        }
                    ],
                    acceptReporters: false
                },
                rgb: {
                    items: [
                        {
                            text: this.context.t('menu.rgb.0'),
                            value: "1"
                        },
                        {
                            text: this.context.t('menu.rgb.1'),
                            value: "2"
                        },
                        {
                            text: this.context.t('menu.rgb.2'),
                            value: "3"
                        }
                    ],
                    acceptReporters: false
                }
            },
            blocks: [
                {
                    subCategory: this.context.name
                },
                ...(onboard ? [{
                    opcode: "minihexa_led_ultrasonic_init",
                    blockType: "command",
                    text: this.context.t('block.minihexa_led_ultrasonic_init'),
                    blockIconURI: this.context.blockIcon,
                    arguments: {}
                }] : []),
                {
                    opcode,
                    ...(onboard ? {hideFromPalette: true} : {}),
                    blockType: "command",
                    text: this.context.t('block.aimech_led_ultrasonic_init'),
                    arguments: {
                        PORT: {
                            type: "string",
                            defaultValue: this.context.defaultPort(opcode, 'PORT'),
                            menu: portMenu,
                            literal: true
                        }
                    },
                    blockIconURI: this.context.blockIcon
                },
                {
                    opcode: "aimech_get_led_ultrasonic_distance",
                    blockType: "reporter",
                    disableMonitor: true,
                    text: this.context.t('block.aimech_get_led_ultrasonic_distance'),
                    arguments: {},
                    blockIconURI: this.context.blockIcon
                },
                {blockType: 'separator'},
                {
                    opcode: "aimech_set_led_ultrasonic_color",
                    blockType: "command",
                    text: this.context.t('block.aimech_set_led_ultrasonic_color'),
                    arguments: {
                        NUMS: {
                            type: "string",
                            defaultValue: "0",
                            menu: "nums",
                            literal: true
                        },
                        COLOR: {
                            type: "square_color",
                            defaultValue: "#ff0000"
                        }
                    },
                    blockIconURI: this.context.blockIcon
                },
                {
                    opcode: "aimech_set_led_ultrasonic_color_arg",
                    blockType: "command",
                    text: this.context.t('block.aimech_set_led_ultrasonic_color_arg'),
                    arguments: {
                        NUMS: {
                            type: "string",
                            defaultValue: "0",
                            menu: "nums",
                            literal: true
                        },
                        RED: {
                            type: "slider255",
                            defaultValue: 255
                        },
                        GREEN: {
                            type: "slider255",
                            defaultValue: 0
                        },
                        BLUE: {
                            type: "slider255",
                            defaultValue: 0
                        }
                    },
                    blockIconURI: this.context.blockIcon
                },
                {
                    opcode: "aimech_close_led_ultrasonic",
                    blockType: "command",
                    text: this.context.t('block.aimech_close_led_ultrasonic'),
                    arguments: {
                        NUMS: {
                            type: "string",
                            defaultValue: "0",
                            menu: "nums",
                            literal: true
                        }
                    },
                    blockIconURI: this.context.blockIcon
                },
                {
                    opcode: "aimech_set_led_ultrasonic_breath",
                    blockType: "command",
                    text: this.context.t('block.aimech_set_led_ultrasonic_breath'),
                    arguments: {
                        NUM: {
                            type: "string",
                            defaultValue: "1",
                            menu: "num",
                            literal: true
                        },
                        RGB: {
                            type: "string",
                            defaultValue: "1",
                            menu: "rgb",
                            literal: true
                        },
                        TIME: {
                            type: "number",
                            defaultValue: 1
                        }
                    },
                    blockIconURI: this.context.blockIcon
                },
                {
                    opcode: "aimech_set_led_ultrasonic_random",
                    blockType: "command",
                    text: this.context.t('block.aimech_set_led_ultrasonic_random'),
                    arguments: {},
                    blockIconURI: this.context.blockIcon
                }
            ]
        };
    }

    // 初始化只由初始化积木收集；读取和控制不隐式补默认端口。
    getPython () {
        this.checkAdapter();
        const templates = {
            aimech_led_ultrasonic_init: {
                template: "",
                imports: [
                    "import Hiwonder_DEV"
                ],
                variables: [
                    "sonar = Hiwonder_DEV.DEV_SONAR(Hiwonder_DEV.Port({PORT}))"
                ]
            },
            aimech_get_led_ultrasonic_distance: {
                template: "sonar.getDistance()"
            },
            aimech_set_led_ultrasonic_color: {
                template: "sonar.setRGB({NUMS},{COLOR.rgb})"
            },
            aimech_set_led_ultrasonic_color_arg: {
                template: "sonar.setRGB({NUMS},{RED},{GREEN},{BLUE})"
            },
            aimech_close_led_ultrasonic: {
                template: "sonar.setRGB({NUMS},0x00,0x00,0x00)"
            },
            aimech_set_led_ultrasonic_breath: {
                template: "sonar.setBreathingCycle({NUM},{RGB},{TIME} * 1000)"
            },
            aimech_set_led_ultrasonic_random: {
                template: "sonar.startSymphony()"
            }
        };
        if (this.context.variant === 'hiwonder-iic') {
            templates.aiblocksboard_led_ultrasonic_init = {
                template: '', imports: ['import Hiwonder_IIC'],
                variables: ['iic = Hiwonder_IIC.IIC()', 'sonar = Hiwonder_IIC.DEV_SONAR(iic,{PORT})']
            };
            delete templates.aimech_led_ultrasonic_init;
        }
        if (this.context.variant === 'hiwonder-dev-onboard') {
            templates.aimech_led_ultrasonic_init.variables = ["sonar = Hiwonder_DEV.DEV_SONAR()"];
            templates.minihexa_led_ultrasonic_init = templates.aimech_led_ultrasonic_init;
        }
        return templates;
    }
}

module.exports = LedUltrasonicBlocks;
