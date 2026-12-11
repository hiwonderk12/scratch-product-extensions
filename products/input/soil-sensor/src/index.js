// 产品积木、菜单、集中 i18n 文案及 Python 规则在本文件维护。

class SoilSensorBlocks {
    constructor (context) {
        this.context = context;
    }

    // 按主控选择积木身份与端口菜单；非板端默认使用通用 DEV 端口驱动。
    adapter () {
        if (this.context.board === 'aiblocksboard') {
            return {opcode: 'aiblocksboard_get_soil_moisture_value', portMenu: 'aiblocks_iicport'};
        }
        return {opcode: 'aimech_get_soil_value', portMenu: 'aimech_iicport'};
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
                    text: this.context.t('block.aimech_get_soil_value'),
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

    // 独立模板保留原 IIC 地址及 read_value API。
    getPython () {
        // 板端先建立共享IIC；设备地址保留在传感器构造参数，不套用DEV.Port。
        if (this.context.board === 'aiblocksboard') {
            return {
                aiblocksboard_get_soil_moisture_value: {
                    imports: ['import Hiwonder_IIC'],
                    variables: ['iic = Hiwonder_IIC.IIC()',
                        'soil = Hiwonder_IIC.DEV_SOIL(iic,{PORT},0x5A)'],
                    template: 'soil.read_value()'
                }
            };
        }
        return {
            aimech_get_soil_value: {
                imports: ['import Hiwonder_DEV'],
                variables: ["soil = Hiwonder_DEV.DEV_SOIL(Hiwonder_DEV.Port({PORT},0x5A))"],
                template: "soil.read_value()"
            }
        };
    }
}

module.exports = SoilSensorBlocks;
