// 风扇作者入口：全部 WonderLab 适配归位 display 输出模块，按主控区分 IIC 与 DEV 端口接口。

class FanBlocks {
    constructor (context) {
        this.context = context;
    }

    getInfo () {
        const usesIic = this.context.board === 'aiblocksboard';
        const menu = usesIic ? 'aiblocks_iicport' :
            (this.context.board === 'aidoggy' ? 'aidoggy_iicport' : 'aimech_iicport');
        return {
            id: 'display', name: this.context.name,
            color1: '#FF6347', color2: '#FF6347', color3: '#FF6347',
            menus: {[menu]: (this.context.hasPorts ? this.context.portMenu() : {acceptReporters: false, items: [{text: 'A', value: '1'}]})},
            blocks: [
                {subCategory: this.context.name},
                usesIic ? {
                    opcode: 'aiblocks_fan_iic_set_module_speed',
                    blockType: 'command',
                    text: this.context.t('block.aiblocks_fan_iic_set_module_speed'),
                    blockIconURI: this.context.blockIcon,
                    arguments: {
                        PORT: {type: 'string', menu: 'aiblocks_iicport', literal: true,
                            defaultValue: this.context.defaultPort('aiblocks_fan_iic_set_module_speed', 'PORT')},
                        SPEED: {type: 'slider100', defaultValue: 80}
                    }
                } : {
                    opcode: 'aimech_fan_iic_set_module_speed',
                    blockType: 'command',
                    text: this.context.t('block.aimech_fan_iic_set_module_speed'),
                    blockIconURI: this.context.blockIcon,
                    arguments: {
                        PORT: {type: 'string', menu, literal: true,
                            defaultValue: this.context.defaultPort('aimech_fan_iic_set_module_speed', 'PORT')},
                        SPEED: {type: 'slider100', defaultValue: 80}
                    }
                }
            ]
        };
    }

    // 只返回当前主控接口的 Python，不能混用不同驱动对象。
    getPython () {
        if (this.context.board === 'aiblocksboard') {
            return {aiblocks_fan_iic_set_module_speed: {
                imports: ['import Hiwonder_IIC'],
                variables: ['iic = Hiwonder_IIC.IIC()', 'iic_fan_{PORT} = Hiwonder_IIC.DEV_FAN(iic,{PORT},0x56)'],
                template: 'iic_fan_{PORT}.set_speed({SPEED})'
            }};
        }
        return {aimech_fan_iic_set_module_speed: {
            imports: ['import Hiwonder_DEV'],
            variables: ['iic_fan_{PORT} = Hiwonder_DEV.DEV_FAN(Hiwonder_DEV.Port({PORT}))'],
            template: 'iic_fan_{PORT}.set_speed({SPEED})'
        }};
    }
}

module.exports = FanBlocks;
