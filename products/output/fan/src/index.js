// 风扇作者入口：全部 WonderLab 适配归位 display 输出模块，按主控区分 IIC/DEV/Port 驱动。

class FanBlocks {
    constructor (context) {
        this.context = context;
    }

    driver () {
        if (['hiwonder-iic', 'hiwonder-dev-port', 'hiwonder-dev-port-aidoggy', 'hiwonder-port'].includes(
            this.context.variant
        )) {
            return this.context.variant;
        }
        throw new Error('fan: 未支持的主控适配 ' + this.context.variant);
    }

    getInfo () {
        const driver = this.driver();
        if (driver === 'hiwonder-port') {
            return {
                id: 'display', name: this.context.name,
                color1: '#FF6347', color2: '#FF6347', color3: '#FF6347',
                menus: {fanport: PORT_MENUS.fanport},
                blocks: [
                    {subCategory: this.context.t('group.fan')},
                    {opcode: 'fan_module_speed', blockType: 'command',
                        text: this.context.t('block.fan_module_speed'),
                        blockIconURI: this.context.blockIcon,
                        arguments: {
                            PORT: {type: 'string', menu: 'fanport', literal: true,
                                defaultValue: this.context.defaultPort('fan_module_speed', 'PORT', 'display')},
                            SPEED: {type: 'slider100', defaultValue: 80}
                        }}
                ]
            };
        }
        const usesIic = driver === 'hiwonder-iic';
        const menu = usesIic ? 'aiblocks_iicport' :
            (driver === 'hiwonder-dev-port-aidoggy' ? 'aidoggy_iicport' : 'aimech_iicport');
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
        const driver = this.driver();
        if (driver === 'hiwonder-port') {
            return {fan_module_speed: {
                imports: ['import Hiwonder_Fan'],
                variables: ['fan_{PORT} = Hiwonder_Fan.Fan(Hiwonder.Port({PORT}))'],
                template: 'fan_{PORT}.set_speed({SPEED})'
            }};
        }
        if (driver === 'hiwonder-iic') {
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
