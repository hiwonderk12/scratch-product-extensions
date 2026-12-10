// 模块积木、菜单、集中四语文案和 Python 规则只在本文件维护。

class TouchSensorBlocks {
    constructor (context) {
        this.context = context;
    }

    // AiDoggy 触摸使用 IIC 端口上的 DEV_TOUCH，与光敏 IO 的驱动和 E/F 菜单分开选择。
    adapter () {
        if (this.context.variant === 'hiwonder-iic') {
            return {opcode: 'aiblocksboard_read_touch', menu: 'aiblocks_iicport', board: true};
        }
        if (['wonderlab', 'hiwonder-dev-port-aidoggy'].includes(this.context.variant)) {
            return {opcode: 'aimech_read_touch',
                menu: this.context.variant === 'hiwonder-dev-port-aidoggy' ? 'aidoggy_iicport' : 'aimech_iicport',
                board: false};
        }
        throw new Error('input/touch-sensor: 未支持的主控适配 ' + this.context.variant);
    }

    getInfo () {
        const {opcode, menu} = this.adapter();
        const blocks = [
            {
                subCategory: this.context.name
            },
            {
                opcode,
                blockType: "Boolean",
                disableMonitor: true,
                text: this.context.t('block.aimech_read_touch'),
                arguments: {
                    PORT: {
                        type: "string",
                        defaultValue: this.context.defaultPort(opcode, 'PORT'),
                        menu,
                        literal: true
                    }
                }
            }
        ];
        return {
            id: "sensor",
            name: this.context.name,
            color1: "#7B68EE",
            color2: "#7B68EE",
            color3: "#7B68EE",
            menus: {
                [menu]: (this.context.hasPorts ? this.context.portMenu() : {acceptReporters: false, items: [{text: 'A', value: '1'}]})
            },
            blocks
        };
    }

    // 仅使用积木时收集初始化；对象名、端口字面值及生成接口保持旧工程语义。
    getPython () {
        const {opcode, board} = this.adapter();
        return {
            [opcode]: {
                template: 'touch.read_state()',
                imports: [
                    board ? "import Hiwonder_IIC" : "import Hiwonder_DEV"
                ],
                variables: [
                    ...(board ? ['iic = Hiwonder_IIC.IIC()'] : []),
                    board ? 'touch = Hiwonder_IIC.DEV_TOUCH(iic,{PORT})' :
                        'touch = Hiwonder_DEV.DEV_TOUCH(Hiwonder_DEV.Port({PORT}))'
                ]
            }
        };
    }
}

module.exports = TouchSensorBlocks;
