// 单入口维护巡线积木、集中四语、菜单和 Python；通道编号与位掩码保持不同语义。

class Line4Blocks {
    constructor (context) {
        this.context = context;
    }

    // 库配置选择真实驱动；不接受只改端口而不匹配 SDK 的未知适配。
    checkAdapter () {
        if (!['hiwonder-dev-port', 'hiwonder-iic'].includes(this.context.variant)) {
            throw new Error('input/line-4: 未知适配 ' + this.context.variant);
        }
    }

    getInfo () {
        this.checkAdapter();
        const board = this.context.variant === 'hiwonder-iic';
        const {opcode: initOpcode} = board ? {opcode: 'aiblocks_linefollower_init'} : {opcode: 'aimech_linefollower_init'};
        const portMenu = board ? 'aiblocks_iicport' : 'aimech_iicport';
        return {
            id: "sensor",
            name: this.context.name,
            color1: "#7B68EE",
            color2: "#7B68EE",
            color3: "#7B68EE",
            menus: {
                [portMenu]: (this.context.hasPorts ? this.context.portMenu() : {acceptReporters: false, items: [{text: 'A', value: '1'}]}),
                linefollows: {
                    items: ['1', '2', '3', '4'].map(value => ({text: value, value})),
                    acceptReporters: false
                },
                linedot: {
                    acceptReporters: false,
                    items: [
                        {text: '◌ ◌ ◌ ◌', value: '0'},
                        {text: '◌ ● ● ◌', value: '6'},
                        {text: '◌ ◌ ● ◌', value: '4'},
                        {text: '◌ ● ◌ ◌', value: '2'},
                        {text: '● ◌ ◌ ●', value: '9'},
                        {text: '● ● ● ●', value: '15'},
                        {text: '● ◌ ● ●', value: '13'},
                        {text: '● ● ◌ ●', value: '11'},
                        {text: '● ◌ ◌ ◌', value: '1'},
                        {text: '● ● ● ◌', value: '7'},
                        {text: '● ◌ ● ◌', value: '5'},
                        {text: '● ● ◌ ◌', value: '3'},
                        {text: '◌ ◌ ◌ ●', value: '8'},
                        {text: '◌ ● ● ●', value: '14'},
                        {text: '◌ ◌ ● ●', value: '12'},
                        {text: '◌ ● ◌ ●', value: '10'}
                    ]
                },
                linedot2: {
                    items: [
                        {
                            text: "◌",
                            value: "0"
                        },
                        {
                            text: "●",
                            value: "1"
                        }
                    ],
                    acceptReporters: false
                },
                linefollows4Mask: {
                    items: [
                        {
                            text: "1",
                            value: "1"
                        },
                        {
                            text: "2",
                            value: "2"
                        },
                        {
                            text: "3",
                            value: "4"
                        },
                        {
                            text: "4",
                            value: "8"
                        }
                    ],
                    acceptReporters: false
                }
            },
            blocks: [
                {
                    subCategory: this.context.name
                },
                {
                    opcode: initOpcode,
                    blockType: "command",
                    text: board ? this.context.t('block.aiblocks_linefollower_init') : this.context.t('block.aimech_linefollower_init'),
                    blockIconURI: this.context.blockIcon,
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
                    opcode: "linefollower_one_status",
                    blockType: "Boolean",
                    disableMonitor: true,
                    text: this.context.t('block.linefollower_one_status'),
                    blockIconURI: this.context.blockIcon,
                    arguments: {
                        NUM: {
                            type: "string",
                            defaultValue: "1",
                            menu: "linefollows4Mask",
                            literal: true
                        },
                        LINE: {
                            type: "string",
                            defaultValue: "0",
                            menu: "linedot2",
                            literal: true
                        }
                    }
                },
                {
                    opcode: "linefollower_status",
                    blockType: "Boolean",
                    disableMonitor: true,
                    text: this.context.t('block.linefollower_status'),
                    blockIconURI: this.context.blockIcon,
                    arguments: {
                        LINE: {
                            type: "string",
                            defaultValue: "0",
                            menu: "linedot",
                            literal: true
                        }
                    }
                },
                {
                    opcode: "linefollower_status_result",
                    blockType: "Boolean",
                    disableMonitor: true,
                    text: this.context.t('block.linefollower_status_result'),
                    blockIconURI: this.context.blockIcon,
                    arguments: {
                        VALUE: {
                            type: "line4",
                            defaultValue: "00"
                        }
                    }
                },
                ...(board ? [{
                    opcode: "linefollower_set_threshold", blockType: "command",
                    text: this.context.t('block.linefollower_set_threshold'),
                    blockIconURI: this.context.blockIcon,
                    arguments: {VALUE: {type: "number", defaultValue: 7}}
                }, {
                    opcode: "linefollower_get_value", blockType: "reporter", disableMonitor: true,
                    text: this.context.t('block.linefollower_get_value'),
                    blockIconURI: this.context.blockIcon,
                    arguments: {NUM: {type: "string", defaultValue: "1", menu: "linefollows", literal: true}}
                }] : []),
                {
                    opcode: "linefollower_read_offset",
                    blockType: "reporter",
                    disableMonitor: true,
                    text: this.context.t('block.linefollower_read_offset'),
                    blockIconURI: this.context.blockIcon,
                    arguments: {}
                }
            ]
        };
    }

    // 仅初始化积木收集独立设备对象；亮灭由选择器区分 == 0 与 > 0。
    getPython () {
        this.checkAdapter();
        const board = this.context.variant === 'hiwonder-iic';
        return {
            [board ? 'aiblocks_linefollower_init' : 'aimech_linefollower_init']: {
                template: "",
                imports: [
                    board ? "import Hiwonder_IIC" : "import Hiwonder_DEV"
                ],
                variables: [
                    ...(board ? ["iic = Hiwonder_IIC.IIC()", "linefollow = Hiwonder_IIC.LINE_FOLLOW_4_module(iic,{PORT})"] :
                        ["linefollow = Hiwonder_DEV.DEV_LINE_FOLLOW_4(Hiwonder_DEV.Port({PORT}))"])
                ]
            },
            linefollower_one_status: {
                template: "(linefollow.get_result_data() & {NUM}) > {LINE}",
                templateSelector: {
                    argument: "LINE",
                    cases: {
                        "0": "(linefollow.get_result_data() & {NUM}) == 0",
                        "1": "(linefollow.get_result_data() & {NUM}) > 0"
                    }
                }
            },
            linefollower_status: {
                template: "linefollow.get_result_data() == {LINE}"
            },
            linefollower_status_result: {
                template: "linefollow.get_result_data() == 0x{VALUE}"
            },
            ...(board ? {
                linefollower_set_threshold: {template: "linefollow.set_ThresholdRatioReg({VALUE})"},
                linefollower_get_value: {template: "linefollow.read_AnalogQuantity({NUM})"}
            } : {}),
            linefollower_read_offset: {
                template: "linefollow.read_offset()"
            }
        };
    }
}

module.exports = Line4Blocks;
