// 本模块在同一入口维护积木、菜单、集中四语和 Python 生成规则。

class TemperatureHumidityBlocks {
    constructor (context) {
        this.context = context;
    }

    // 驱动由库配置选择；拒绝未知适配，避免仅更换端口却调用错误 SDK。
    adapter () {
        if (this.context.variant === 'hiwonder-iic') {
            return {opcode: 'aiblocksboard_temphumi_init', portMenu: 'aiblocks_iicport', board: true};
        }
        if (['hiwonder-dev-port', 'hiwonder-dev-port-aidoggy'].includes(this.context.variant)) {
            return {opcode: 'aimech_temphumi_init',
                portMenu: this.context.variant === 'hiwonder-dev-port-aidoggy' ? 'aidoggy_iicport' : 'aimech_iicport',
                board: false};
        }
        throw new Error('input/temperature-humidity: 未知适配 ' + this.context.variant);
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
                [portMenu]: (this.context.hasPorts ? this.context.portMenu() : {acceptReporters: false, items: [{text: 'A', value: '1'}]}),
                ...(portMenu === 'aidoggy_iicport' ? {aimech_iicport: (this.context.ports('IIC').length ? this.context.portMenu('IIC') : {acceptReporters: false, items: [{text: 'A', value: '1'}]})} : {}),
                temphumi: {
                    items: [
                        {
                            text: this.context.t('menu.temphumi.0'),
                            value: "0"
                        },
                        {
                            text: this.context.t('menu.temphumi.1'),
                            value: "1"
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
                    opcode,
                    blockType: "command",
                    text: this.context.t('block.aimech_temphumi_init'),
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
                    opcode: "aimech_get_temp_and_humi",
                    blockType: "reporter",
                    disableMonitor: true,
                    text: this.context.t('block.aimech_get_temp_and_humi'),
                    arguments: {},
                    blockIconURI: this.context.blockIcon
                },
                {
                    opcode: "aimech_get_temp_or_humi",
                    blockType: "reporter",
                    disableMonitor: true,
                    text: this.context.t('block.aimech_get_temp_or_humi'),
                    arguments: {
                        TEMPHUMI: {
                            type: "string",
                            defaultValue: "0",
                            menu: "temphumi",
                            literal: true
                        }
                    },
                    blockIconURI: this.context.blockIcon
                }
            ]
        };
    }

    // 初始化只由初始化积木收集；读取和控制不隐式补默认端口。
    getPython () {
        const {opcode, board} = this.adapter();
        return {
            [opcode]: {
                template: "",
                imports: [board ? 'import Hiwonder_IIC' : 'import Hiwonder_DEV'],
                // 板端与其他IIC输入共用总线，机器人保持DEV端口对象和原初始化身份。
                variables: board ? ['iic = Hiwonder_IIC.IIC()', 'temphumi = Hiwonder_IIC.DEV_TH(iic,{PORT})'] :
                    ['temphumi = Hiwonder_DEV.DEV_TH(Hiwonder_DEV.Port({PORT}))']
            },
            aimech_get_temp_and_humi: {
                template: "temphumi.read_Temp_Humi()"
            },
            aimech_get_temp_or_humi: {
                template: "temphumi.read_Temp_Humi()[{TEMPHUMI}]"
            }
        };
    }
}

module.exports = TemperatureHumidityBlocks;
