// 产品积木、菜单、集中 i18n 文案及 Python 规则在本文件维护。

class LightSensorBlocks {
    constructor (context) {
        this.context = context;
    }

    // 按主控选择积木身份与端口菜单；非板端默认使用通用 DEV 端口驱动。
    adapter () {
        if (this.context.board === 'aiblocksboard') {
            return {opcode: 'aiblocksboard_read_light', portMenu: 'aiblocks_iicport'};
        }
        return {opcode: 'aimech_read_light', portMenu: 'aimech_iicport'};
    }

    getInfo () {
        const {opcode, portMenu} = this.adapter();
        return {
            id: 'sensor',
            name: this.context.name,
            color1: '#7B68EE',
            color2: '#7B68EE',
            color3: '#7B68EE',
            blocks: [
                {
                    subCategory: this.context.name
                },
                {
                    opcode,
                    blockType: 'reporter',
                    text: this.context.t('block.aimech_read_light'),
                    disableMonitor: true,
                    blockIconURI: this.context.blockIcon,
                    arguments: {
                        PORT: {
                            type: 'string',
                            menu: portMenu,
                            defaultValue: this.context.defaultPort(opcode, 'PORT'),
                            literal: true
                        }
                    }
                }
            ],
            menus: {
                [portMenu]: (this.context.hasPorts ? this.context.portMenu() : {acceptReporters: false, items: [{text: 'A', value: '1'}]})
            }
        };
    }

    // 生成规则按设备 SDK 初始化与取值，只在用到该积木时收集依赖。
    getPython () {
        // 板端先建立共享IIC；设备地址保留在传感器构造参数，不套用DEV.Port。
        if (this.context.board === 'aiblocksboard') {
            return {
                aiblocksboard_read_light: {
                    imports: ['import Hiwonder_IIC'],
                    variables: ['iic = Hiwonder_IIC.IIC()',
                        'light = Hiwonder_IIC.DEV_LIGHT(iic,{PORT})'],
                    template: 'light.read_value()'
                }
            };
        }
        return {
            aimech_read_light: {
                imports: ['import Hiwonder_DEV'],
                variables: ["light = Hiwonder_DEV.DEV_LIGHT(Hiwonder_DEV.Port({PORT}))"],
                template: "light.read_value()"
            }
        };
    }
}

module.exports = LightSensorBlocks;
