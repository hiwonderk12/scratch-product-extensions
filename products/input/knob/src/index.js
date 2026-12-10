// 模块积木、菜单、集中四语文案和 Python 规则只在本文件维护。

class KnobBlocks {
    constructor (context) {
        this.context = context;
    }

    // 同时选择积木身份、端口菜单和驱动；wonderlab是已登记的五AI适配，不作默认回退。
    adapter () {
        if (this.context.variant === 'hiwonder-iic') {
            return {opcode: 'aiblocksboard_read_knob', portMenu: 'aiblocks_iicport', board: true};
        }
        if (this.context.variant === 'wonderlab') {
            return {opcode: 'aimech_read_knob', portMenu: 'aimech_iicport', board: false};
        }
        throw new Error('input/knob: 未知适配 ' + this.context.variant);
    }

    getInfo () {
        const {opcode, portMenu} = this.adapter();
        return {
            id: "sensor",
            name: this.context.name,
            color1: "#7B68EE",
            color2: "#7B68EE",
            color3: "#7B68EE",
            menus: {
                [portMenu]: (this.context.hasPorts ? this.context.portMenu() : {acceptReporters: false, items: [{text: 'A', value: '1'}]})
            },
            blocks: [
                {
                    subCategory: this.context.name
                },
                {
                    opcode,
                    blockType: "reporter",
                    disableMonitor: true,
                    text: this.context.t('block.aimech_read_knob'),
                    blockIconURI: this.context.blockIcon,
                    arguments: {
                        PORT: {
                            type: "string",
                            defaultValue: this.context.defaultPort(opcode, 'PORT'),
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
        const {opcode, board} = this.adapter();
        return {
            [opcode]: {
                template: "knob.read_value()",
                imports: [
                    board ? "import Hiwonder_IIC" : "import Hiwonder_DEV"
                ],
                variables: [
                    ...(board ? ["iic = Hiwonder_IIC.IIC()"] : []),
                    board ? "knob = Hiwonder_IIC.DEV_KNOB(iic,{PORT})" :
                        "knob = Hiwonder_DEV.DEV_KNOB(Hiwonder_DEV.Port({PORT}))"
                ]
            }
        };
    }
}

module.exports = KnobBlocks;
