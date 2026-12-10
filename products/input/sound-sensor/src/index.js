// 模块积木、菜单、集中四语文案和 Python 规则只在本文件维护。

class SoundSensorBlocks {
    constructor (context) {
        this.context = context;
    }

    // 同时选择积木身份、端口菜单和驱动；wonderlab与aidoggy均使用DEV接口，不作默认回退。
    adapter () {
        if (this.context.variant === 'hiwonder-iic') {
            return {opcode: 'aiblocksboard_read_sound', portMenu: 'aiblocks_iicport', board: true};
        }
        if (['wonderlab', 'hiwonder-dev-port-aidoggy'].includes(this.context.variant)) {
            return {
                opcode: 'aimech_read_sound',
                portMenu: this.context.variant === 'hiwonder-dev-port-aidoggy' ? 'aidoggy_iicport' : 'aimech_iicport',
                board: false
            };
        }
        throw new Error('input/sound-sensor: 未知适配 ' + this.context.variant);
    }

    getInfo () {
        const {opcode, portMenu, board} = this.adapter();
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
                    text: this.context.t('block.aimech_read_sound'),
                    arguments: {
                        PORT: {
                            type: "string",
                            defaultValue: this.context.defaultPort(opcode, 'PORT'),
                            menu: portMenu,
                            literal: true
                        }
                    }
                },
                ...(board ? [{
                    opcode: "aiblocksboard_sound_init",
                    blockType: "command",
                    hideFromPalette: true,
                    text: this.context.t('block.aiblocksboard_sound_init'),
                    arguments: {
                        PORT: {
                            type: "string",
                            defaultValue: "1",
                            menu: portMenu,
                            literal: true
                        }
                    }
                }] : [])
            ]
        };
    }

    // 仅使用积木时收集初始化；对象名、端口字面值及生成接口保持旧工程语义。
    getPython () {
        const {opcode, board} = this.adapter();
        return {
            [opcode]: {
                template: "sound.read_value()",
                imports: [
                    board ? "import Hiwonder_IIC" : "import Hiwonder_DEV"
                ],
                variables: [
                    ...(board ? ["iic = Hiwonder_IIC.IIC()"] : []),
                    board ? "sound = Hiwonder_IIC.DEV_SOUND(iic,{PORT})" :
                        "sound = Hiwonder_DEV.DEV_SOUND(Hiwonder_DEV.Port({PORT}))"
                ]
            },
            ...(board ? {
                aiblocksboard_sound_init: {
                    template: "",
                    imports: ["import Hiwonder_IIC"],
                    variables: [
                        "iic = Hiwonder_IIC.IIC()",
                        "sound = Hiwonder_IIC.DEV_SOUND(iic,{PORT})"
                    ]
                }
            } : {})
        };
    }
}

module.exports = SoundSensorBlocks;
