// 模块积木、菜单、集中四语文案和 Python 规则只在本文件维护。

class RgbModuleBlocks {
    constructor (context) {
        this.context = context;
    }

    // 根据主控适配选择 IIC 端口菜单与驱动分支，拒绝未登记适配。
    portMenu () {
        if (this.context.variant === 'hiwonder-iic') return 'aiblocks_iicport';
        if (this.context.variant === 'hiwonder-dev-port-aidoggy') return 'aidoggy_iicport';
        if (this.context.variant === 'wonderlab') return 'aimech_iicport';
        throw new Error('output/rgb-module: 未支持的主控适配 ' + this.context.variant);
    }

    getInfo () {
        const portMenu = this.portMenu();
        const usesIic = this.context.variant === 'hiwonder-iic';
        const rgbIcon = this.context.blockIcon;
        const makeIicBlocks = () => [
            {
                opcode: "aiblocksboard_rgb_module_color_set",
                blockType: "command",
                text: this.context.t('block.aimech_rgb_module_color_set'),
                blockIconURI: rgbIcon,
                arguments: {
                    PORT: {
                        type: "string",
                        defaultValue: this.context.defaultPort('aiblocksboard_rgb_module_color_set', 'PORT'),
                        menu: portMenu,
                        literal: true
                    },
                    RED: {type: "slider255", defaultValue: 255},
                    GREEN: {type: "slider255", defaultValue: 0},
                    BLUE: {type: "slider255", defaultValue: 0}
                }
            },
            {
                opcode: "aiblocksboard_rgb_module_color_select",
                blockType: "command",
                text: this.context.t('block.aimech_rgb_module_color_select'),
                blockIconURI: rgbIcon,
                arguments: {
                    PORT: {
                        type: "string",
                        defaultValue: this.context.defaultPort('aiblocksboard_rgb_module_color_select', 'PORT'),
                        menu: portMenu,
                        literal: true
                    },
                    COLOR: {type: "square_color", defaultValue: "#ff0000"}
                }
            },
            {
                opcode: "aiblocksboard_rgb_module_breath_one",
                blockType: "command",
                text: this.context.t('block.aimech_rgb_module_breath_one'),
                blockIconURI: rgbIcon,
                arguments: {
                    PORT: {
                        type: "string",
                        defaultValue: this.context.defaultPort('aiblocksboard_rgb_module_breath_one', 'PORT'),
                        menu: portMenu,
                        literal: true
                    },
                    COLOR: {type: "string", defaultValue: "0", menu: "light_colors", literal: true},
                    CYCLE: {type: "number", defaultValue: 1}
                }
            },
            {
                opcode: "aiblocksboard_rgb_module_breath",
                blockType: "command",
                text: this.context.t('block.aimech_rgb_module_breath'),
                blockIconURI: rgbIcon,
                arguments: {
                    PORT: {
                        type: "string",
                        defaultValue: this.context.defaultPort('aiblocksboard_rgb_module_breath', 'PORT'),
                        menu: portMenu,
                        literal: true
                    }
                }
            },
            {
                opcode: "aiblocksboard_rgb_module_close",
                blockType: "command",
                text: this.context.t('block.aimech_rgb_module_close'),
                blockIconURI: rgbIcon,
                arguments: {
                    PORT: {
                        type: "string",
                        defaultValue: this.context.defaultPort('aiblocksboard_rgb_module_close', 'PORT'),
                        menu: portMenu,
                        literal: true
                    }
                }
            },
            // 旧教案显式包含 RGB 初始化积木；隐藏以保持旧工程可加载。
            {
                opcode: "aiblocksboard_rgb_module_init",
                blockType: "command",
                hideFromPalette: true,
                text: this.context.t('block.aiblocksboard_rgb_module_init'),
                blockIconURI: rgbIcon,
                arguments: {
                    PORT: {
                        type: "string",
                        defaultValue: "1",
                        menu: portMenu,
                        literal: true
                    }
                }
            }
        ];
        return {
            id: "display",
            name: this.context.name,
            color1: "#FF6347",
            color2: "#FF6347",
            color3: "#FF6347",
            menus: {
                [portMenu]: (this.context.hasPorts ? this.context.portMenu() : {acceptReporters: false, items: [{text: 'A', value: '1'}]}),
                light_colors: {
                    items: [
                        {
                            text: this.context.t('menu.light_colors.0'),
                            value: "0"
                        },
                        {
                            text: this.context.t('menu.light_colors.1'),
                            value: "1"
                        },
                        {
                            text: this.context.t('menu.light_colors.2'),
                            value: "2"
                        },
                        {
                            text: this.context.t('menu.light_colors.3'),
                            value: "3"
                        },
                        {
                            text: this.context.t('menu.light_colors.4'),
                            value: "4"
                        },
                        {
                            text: this.context.t('menu.light_colors.5'),
                            value: "5"
                        },
                        {
                            text: this.context.t('menu.light_colors.6'),
                            value: "6"
                        }
                    ],
                    acceptReporters: false
                }
            },
            blocks: usesIic ? [{subCategory: this.context.name}, ...makeIicBlocks()] : [
                {
                    subCategory: this.context.name
                },
                {
                    opcode: "aimech_rgb_module_color_set",
                    blockType: "command",
                    text: this.context.t('block.aimech_rgb_module_color_set'),
                    blockIconURI: this.context.blockIcon,
                    arguments: {
                        PORT: {
                            type: "string",
                            defaultValue: this.context.defaultPort('aimech_rgb_module_color_set', 'PORT'),
                            menu: portMenu,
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
                    }
                },
                {
                    opcode: "aimech_rgb_module_color_select",
                    blockType: "command",
                    text: this.context.t('block.aimech_rgb_module_color_select'),
                    blockIconURI: this.context.blockIcon,
                    arguments: {
                        PORT: {
                            type: "string",
                            defaultValue: this.context.defaultPort('aimech_rgb_module_color_select', 'PORT'),
                            menu: portMenu,
                            literal: true
                        },
                        COLOR: {
                            type: "square_color",
                            defaultValue: "#ff0000"
                        }
                    }
                },
                {
                    opcode: "aimech_rgb_module_breath_one",
                    blockType: "command",
                    text: this.context.t('block.aimech_rgb_module_breath_one'),
                    blockIconURI: this.context.blockIcon,
                    arguments: {
                        PORT: {
                            type: "string",
                            defaultValue: this.context.defaultPort('aimech_rgb_module_breath_one', 'PORT'),
                            menu: portMenu,
                            literal: true
                        },
                        COLOR: {
                            type: "string",
                            defaultValue: "0",
                            menu: "light_colors",
                            literal: true
                        },
                        CYCLE: {
                            type: "number",
                            defaultValue: 1
                        }
                    }
                },
                {
                    opcode: "aimech_rgb_module_breath",
                    blockType: "command",
                    text: this.context.t('block.aimech_rgb_module_breath'),
                    blockIconURI: this.context.blockIcon,
                    arguments: {
                        PORT: {
                            type: "string",
                            defaultValue: this.context.defaultPort('aimech_rgb_module_breath', 'PORT'),
                            menu: portMenu,
                            literal: true
                        }
                    }
                },
                {
                    opcode: "aimech_rgb_module_close",
                    blockType: "command",
                    text: this.context.t('block.aimech_rgb_module_close'),
                    blockIconURI: this.context.blockIcon,
                    arguments: {
                        PORT: {
                            type: "string",
                            defaultValue: this.context.defaultPort('aimech_rgb_module_close', 'PORT'),
                            menu: portMenu,
                            literal: true
                        }
                    }
                }
            ]
        };
    }

    // 仅使用积木时收集初始化；对象名、端口字面值及生成接口保持旧工程语义。
    getPython () {
        this.portMenu();
        if (this.context.variant === 'hiwonder-iic') {
            const imports = ["import Hiwonder_IIC"];
            const variables = [
                "iic = Hiwonder_IIC.IIC()",
                "rgbModule_{PORT} = Hiwonder_IIC.DEV_RGB(iic,{PORT})"
            ];
            return {
                aiblocksboard_rgb_module_color_set: {
                    template: "rgbModule_{PORT}.set_rgb({RED},{GREEN},{BLUE})",
                    imports,
                    variables
                },
                aiblocksboard_rgb_module_color_select: {
                    template: "rgbModule_{PORT}.set_rgb({COLOR.rgb})",
                    imports,
                    variables
                },
                aiblocksboard_rgb_module_breath_one: {
                    template: "rgbModule_{PORT}.set_Breathing({COLOR},{CYCLE})",
                    imports,
                    variables
                },
                aiblocksboard_rgb_module_breath: {
                    template: "rgbModule_{PORT}.setRGBBreathingValue(5,10,15,40)",
                    imports,
                    variables
                },
                aiblocksboard_rgb_module_close: {
                    template: "rgbModule_{PORT}.set_rgb(0, 0, 0)",
                    imports,
                    variables
                },
                aiblocksboard_rgb_module_init: {
                    template: "",
                    imports,
                    variables
                }
            };
        }
        return {
            aimech_rgb_module_color_set: {
                template: "rgbModule_{PORT}.set_rgb({RED},{GREEN},{BLUE})",
                imports: [
                    "import Hiwonder_DEV"
                ],
                variables: [
                    "rgbModule_{PORT} = Hiwonder_DEV.DEV_RGB(Hiwonder_DEV.Port({PORT}))"
                ]
            },
            aimech_rgb_module_color_select: {
                template: "rgbModule_{PORT}.set_rgb({COLOR.rgb})",
                imports: [
                    "import Hiwonder_DEV"
                ],
                variables: [
                    "rgbModule_{PORT} = Hiwonder_DEV.DEV_RGB(Hiwonder_DEV.Port({PORT}))"
                ]
            },
            aimech_rgb_module_breath_one: {
                template: "rgbModule_{PORT}.set_Breathing({COLOR},{CYCLE})",
                imports: [
                    "import Hiwonder_DEV"
                ],
                variables: [
                    "rgbModule_{PORT} = Hiwonder_DEV.DEV_RGB(Hiwonder_DEV.Port({PORT}))"
                ]
            },
            aimech_rgb_module_breath: {
                template: "rgbModule_{PORT}.setRGBBreathingValue(5,10,15,40)",
                imports: [
                    "import Hiwonder_DEV"
                ],
                variables: [
                    "rgbModule_{PORT} = Hiwonder_DEV.DEV_RGB(Hiwonder_DEV.Port({PORT}))"
                ]
            },
            aimech_rgb_module_close: {
                template: "rgbModule_{PORT}.set_rgb(0, 0, 0)",
                imports: [
                    "import Hiwonder_DEV"
                ],
                variables: [
                    "rgbModule_{PORT} = Hiwonder_DEV.DEV_RGB(Hiwonder_DEV.Port({PORT}))"
                ]
            }
        };
    }
}

module.exports = RgbModuleBlocks;
