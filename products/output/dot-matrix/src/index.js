class DotMatrixBlocks {
    constructor(context) {
        this.context = context; }

    adapter() {
        switch (this.context.variant) {
            case 'hiwonder-dev-port': return { usesIic: false, portMenu: 'aiblocks_iicport' };
            case 'hiwonder-dev-port-aidoggy': return { usesIic: false, portMenu: 'aidoggy_iicport' };
            case 'hiwonder-iic': return { usesIic: true, portMenu: 'aiblocks_iicport' };
            default: throw new Error('dot-matrix: 未支持的主控适配 ' + this.context.variant);
        }
    }

    getInfo() {
        const { usesIic, portMenu } = this.adapter();
        const blocks = usesIic ? [
            {
                opcode: "aiblocksboard_matrixLed_brightness",
                "blockType": "command",
                "text": this.context.t('block.brightness'),
                "blockIconURI": this.context.blockIcon,
                "arguments": {
                    PORT: {
                        "type": "string",
                        "defaultValue": this.context.defaultPort('aiblocksboard_matrixLed_brightness', 'PORT'),
                        "menu": portMenu,
                        "literal": true
                    },
                    "BRIGHT": {
                        "type": "slider8",
                        "defaultValue": 8
                    }
                }
            },
            {
                opcode: "aiblocksboard_matrixLed_show_num",
                "blockType": "command",
                "text": this.context.t('block.number'),
                "blockIconURI": this.context.blockIcon,
                "arguments": {
                    PORT: {
                        "type": "string",
                        "defaultValue": this.context.defaultPort('aiblocksboard_matrixLed_show_num', 'PORT'),
                        "menu": portMenu,
                        "literal": true
                    },
                    "DATA": {
                        "type": "number",
                        "defaultValue": 0
                    }
                }
            },
            {
                opcode: "aiblocksboard_matrixLed_show_str",
                "blockType": "command",
                "text": this.context.t('block.text'),
                "blockIconURI": this.context.blockIcon,
                "arguments": {
                    PORT: {
                        "type": "string",
                        "defaultValue": this.context.defaultPort('aiblocksboard_matrixLed_show_str', 'PORT'),
                        "menu": portMenu,
                        "literal": true
                    },
                    "XPOS": {
                        "type": "number",
                        "defaultValue": 0
                    },
                    "YPOS": {
                        "type": "number",
                        "defaultValue": 0
                    },
                    "STR": {
                        "type": "string",
                        "defaultValue": "Hi"
                    },
                    "SCROLL": {
                        "type": "string",
                        "defaultValue": "False",
                        "menu": "scroll",
                        "literal": true
                    }
                }
            },
            {
                opcode: "aiblocksboard_matrixLed_pos_onoff",
                "blockType": "command",
                "text": this.context.t('block.pixel'),
                "blockIconURI": this.context.blockIcon,
                "arguments": {
                    PORT: {
                        "type": "string",
                        "defaultValue": this.context.defaultPort('aiblocksboard_matrixLed_pos_onoff', 'PORT'),
                        "menu": portMenu,
                        "literal": true
                    },
                    "XPOS": {
                        "type": "number",
                        "defaultValue": 0
                    },
                    "YPOS": {
                        "type": "number",
                        "defaultValue": 0
                    },
                    "LEDSTATUS": {
                        "type": "string",
                        "defaultValue": "1",
                        "menu": "ledstatus",
                        "literal": true
                    }
                }
            },
            {
                opcode: "aiblocksboard_matrix_led",
                "blockType": "command",
                "text": this.context.t('block.bitmap'),
                "blockIconURI": this.context.blockIcon,
                "arguments": {
                    PORT: {
                        "type": "string",
                        "defaultValue": this.context.defaultPort('aiblocksboard_matrix_led', 'PORT'),
                        "menu": portMenu,
                        "literal": true
                    },
                    "MATRIX": {
                        "type": "led_matrix",
                        "defaultValue": "11111111111111111111111111111111111111111111111111111111111111111111111111111111111111111111111111111111111111111111111111111111"
                    }
                }
            },
            {
                opcode: "aiblocksboard_clear_matrix_led",
                "blockType": "command",
                "text": this.context.t('block.clear'),
                "blockIconURI": this.context.blockIcon,
                "arguments": {
                    PORT: {
                        "type": "string",
                        "defaultValue": this.context.defaultPort('aiblocksboard_clear_matrix_led', 'PORT'),
                        "menu": portMenu,
                        "literal": true
                    }
                }
            },
            // 旧教案显式包含点阵初始化积木；隐藏以保持旧工程可加载。
            {
                opcode: "aiblocksboard_matrixLed_init",
                "blockType": "command",
                hideFromPalette: true,
                "text": this.context.t('block.aiblocksboard_matrixLed_init'),
                "blockIconURI": this.context.blockIcon,
                "arguments": {
                    PORT: {
                        "type": "string",
                        "defaultValue": "1",
                        "menu": portMenu,
                        "literal": true
                    }
                }
            }
        ] : [
            {
                opcode: "aimech_matrixLed_brightness",
                "blockType": "command",
                "text": this.context.t('block.brightness'),
                "blockIconURI": this.context.blockIcon,
                "arguments": {
                    PORT: {
                        "type": "string",
                        "defaultValue": this.context.defaultPort('aimech_matrixLed_brightness', 'PORT'),
                        "menu": portMenu,
                        "literal": true
                    },
                    "BRIGHT": {
                        "type": "slider8",
                        "defaultValue": 8
                    }
                }
            },
            {
                opcode: "aimech_matrixLed_show_num",
                "blockType": "command",
                "text": this.context.t('block.number'),
                "blockIconURI": this.context.blockIcon,
                "arguments": {
                    PORT: {
                        "type": "string",
                        "defaultValue": this.context.defaultPort('aimech_matrixLed_show_num', 'PORT'),
                        "menu": portMenu,
                        "literal": true
                    },
                    "DATA": {
                        "type": "number",
                        "defaultValue": 0
                    }
                }
            },
            {
                opcode: "aimech_matrixLed_show_str",
                "blockType": "command",
                "text": this.context.t('block.text'),
                "blockIconURI": this.context.blockIcon,
                "arguments": {
                    PORT: {
                        "type": "string",
                        "defaultValue": this.context.defaultPort('aimech_matrixLed_show_str', 'PORT'),
                        "menu": portMenu,
                        "literal": true
                    },
                    "XPOS": {
                        "type": "number",
                        "defaultValue": 0
                    },
                    "YPOS": {
                        "type": "number",
                        "defaultValue": 0
                    },
                    "STR": {
                        "type": "string",
                        "defaultValue": "Hi"
                    },
                    "SCROLL": {
                        "type": "string",
                        "defaultValue": "False",
                        "menu": "scroll",
                        "literal": true
                    }
                }
            },
            {
                opcode: "aimech_matrixLed_pos_onoff",
                "blockType": "command",
                "text": this.context.t('block.pixel'),
                "blockIconURI": this.context.blockIcon,
                "arguments": {
                    PORT: {
                        "type": "string",
                        "defaultValue": this.context.defaultPort('aimech_matrixLed_pos_onoff', 'PORT'),
                        "menu": portMenu,
                        "literal": true
                    },
                    "XPOS": {
                        "type": "number",
                        "defaultValue": 0
                    },
                    "YPOS": {
                        "type": "number",
                        "defaultValue": 0
                    },
                    "LEDSTATUS": {
                        "type": "string",
                        "defaultValue": "1",
                        "menu": "ledstatus",
                        "literal": true
                    }
                }
            },
            {
                opcode: "aimech_matrix_led",
                "blockType": "command",
                "text": this.context.t('block.bitmap'),
                "blockIconURI": this.context.blockIcon,
                "arguments": {
                    PORT: {
                        "type": "string",
                        "defaultValue": this.context.defaultPort('aimech_matrix_led', 'PORT'),
                        "menu": portMenu,
                        "literal": true
                    },
                    "MATRIX": {
                        "type": "led_matrix",
                        "defaultValue": "11111111111111111111111111111111111111111111111111111111111111111111111111111111111111111111111111111111111111111111111111111111"
                    }
                }
            },
            {
                opcode: "aimech_clear_matrix_led",
                "blockType": "command",
                "text": this.context.t('block.clear'),
                "blockIconURI": this.context.blockIcon,
                "arguments": {
                    PORT: {
                        "type": "string",
                        "defaultValue": this.context.defaultPort('aimech_clear_matrix_led', 'PORT'),
                        "menu": portMenu,
                        "literal": true
                    }
                }
            }
        ];
                return {
            id: 'display', name: this.context.name,
            color1: '#FF6347', color2: '#FF6347', color3: '#FF6347',
            menus: {
                [portMenu]: (this.context.hasPorts ? this.context.portMenu() : {acceptReporters: false, items: [{text: 'A', value: '1'}]}),
                "ledstatus": {
                    "items": [
                        {
                            "text": this.context.t('menu.pixel.on'),
                            "value": "1"
                        },
                        {
                            "text": this.context.t('menu.pixel.off'),
                            "value": "0"
                        }
                    ],
                    "acceptReporters": false
                },
                "scroll": {
                    "items": [
                        {
                            "text": this.context.t('menu.scroll.no'),
                            "value": "False"
                        },
                        {
                            "text": this.context.t('menu.scroll.yes'),
                            "value": "True"
                        }
                    ],
                    "acceptReporters": false
                }
            },
            blocks: [{ subCategory: this.context.name }, ...blocks]
        };
    }

    getPython() {
        const { usesIic } = this.adapter();
        return usesIic ? {
            "aiblocksboard_matrixLed_brightness": {
                "template": "matrix_{PORT}.setBrightness({BRIGHT})",
                "imports": [
                    "import Hiwonder_IIC"
                ],
                "variables": [
                    "iic = Hiwonder_IIC.IIC()",
                    "matrix_{PORT} = Hiwonder_IIC.DEV_LEDMatrix(iic,{PORT})"
                ]
            },
            "aiblocksboard_matrixLed_show_num": {
                "template": "matrix_{PORT}.showNum({DATA})",
                "imports": [
                    "import Hiwonder_IIC"
                ],
                "variables": [
                    "iic = Hiwonder_IIC.IIC()",
                    "matrix_{PORT} = Hiwonder_IIC.DEV_LEDMatrix(iic,{PORT})"
                ]
            },
            "aiblocksboard_matrixLed_show_str": {
                "template": "matrix_{PORT}.drawStr({XPOS},{YPOS},{STR},{SCROLL})",
                "imports": [
                    "import Hiwonder_IIC"
                ],
                "variables": [
                    "iic = Hiwonder_IIC.IIC()",
                    "matrix_{PORT} = Hiwonder_IIC.DEV_LEDMatrix(iic,{PORT})"
                ]
            },
            "aiblocksboard_matrixLed_pos_onoff": {
                "template": "matrix_{PORT}.setLedOnOff({XPOS},{YPOS},{LEDSTATUS})",
                "imports": [
                    "import Hiwonder_IIC"
                ],
                "variables": [
                    "iic = Hiwonder_IIC.IIC()",
                    "matrix_{PORT} = Hiwonder_IIC.DEV_LEDMatrix(iic,{PORT})"
                ]
            },
            "aiblocksboard_matrix_led": {
                "template": "matrix_{PORT}.drawBitMap(({MATRIX.bitmap}))",
                "imports": [
                    "import Hiwonder_IIC"
                ],
                "variables": [
                    "iic = Hiwonder_IIC.IIC()",
                    "matrix_{PORT} = Hiwonder_IIC.DEV_LEDMatrix(iic,{PORT})"
                ]
            },
            "aiblocksboard_clear_matrix_led": {
                "template": "matrix_{PORT}.clear()",
                "imports": [
                    "import Hiwonder_IIC"
                ],
                "variables": [
                    "iic = Hiwonder_IIC.IIC()",
                    "matrix_{PORT} = Hiwonder_IIC.DEV_LEDMatrix(iic,{PORT})"
                ]
            },
            "aiblocksboard_matrixLed_init": {
                "template": "",
                "imports": [
                    "import Hiwonder_IIC"
                ],
                "variables": [
                    "iic = Hiwonder_IIC.IIC()",
                    "matrix_{PORT} = Hiwonder_IIC.DEV_LEDMatrix(iic,{PORT})"
                ]
            }
        } : {
            "aimech_matrixLed_brightness": {
                "template": "ledMatrix_{PORT}.setBrightness({BRIGHT})",
                "imports": [
                    "import Hiwonder_DEV"
                ],
                "variables": [
                    "ledMatrix_{PORT} = Hiwonder_DEV.DEV_LEDMatrix(Hiwonder_DEV.Port({PORT}))"
                ]
            },
            "aimech_matrixLed_show_num": {
                "template": "ledMatrix_{PORT}.showNum({DATA})",
                "imports": [
                    "import Hiwonder_DEV"
                ],
                "variables": [
                    "ledMatrix_{PORT} = Hiwonder_DEV.DEV_LEDMatrix(Hiwonder_DEV.Port({PORT}))"
                ]
            },
            "aimech_matrixLed_show_str": {
                "template": "ledMatrix_{PORT}.drawStr({XPOS},{YPOS},{STR},{SCROLL})",
                "imports": [
                    "import Hiwonder_DEV"
                ],
                "variables": [
                    "ledMatrix_{PORT} = Hiwonder_DEV.DEV_LEDMatrix(Hiwonder_DEV.Port({PORT}))"
                ]
            },
            "aimech_matrixLed_pos_onoff": {
                "template": "ledMatrix_{PORT}.setLedOnOff({XPOS},{YPOS},{LEDSTATUS})",
                "imports": [
                    "import Hiwonder_DEV"
                ],
                "variables": [
                    "ledMatrix_{PORT} = Hiwonder_DEV.DEV_LEDMatrix(Hiwonder_DEV.Port({PORT}))"
                ]
            },
            "aimech_matrix_led": {
                "template": "ledMatrix_{PORT}.drawBitMap(({MATRIX.bitmap}))",
                "imports": [
                    "import Hiwonder_DEV"
                ],
                "variables": [
                    "ledMatrix_{PORT} = Hiwonder_DEV.DEV_LEDMatrix(Hiwonder_DEV.Port({PORT}))"
                ]
            },
            "aimech_clear_matrix_led": {
                "template": "ledMatrix_{PORT}.clear()",
                "imports": [
                    "import Hiwonder_DEV"
                ],
                "variables": [
                    "ledMatrix_{PORT} = Hiwonder_DEV.DEV_LEDMatrix(Hiwonder_DEV.Port({PORT}))"
                ]
            }
        };
    }
}

module.exports = DotMatrixBlocks;
