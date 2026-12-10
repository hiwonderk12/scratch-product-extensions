// 模块积木、菜单、集中四语文案和 Python 规则只在本文件维护。

class InfraredSensorBlocks {
    constructor (context) {
        this.context = context;
    }

    // miniHexa保留原始IO；板端、AiDoggy与五AI分别使用IIC、aidoggy_iicport与DEV端口。
    usesRawIo () {
        if (!['wonderlab', 'hiwonder-dev-raw-io', 'hiwonder-iic', 'hiwonder-dev-port-aidoggy'].includes(this.context.variant)) {
            throw new Error('input/infrared-sensor: 未支持的主控适配 ' + this.context.variant);
        }
        return this.context.variant === 'hiwonder-dev-raw-io';
    }

    getInfo () {
        const usesRawIo = this.usesRawIo();
        const board = this.context.variant === 'hiwonder-iic';
        const {opcode} = board ? {opcode: 'aiblocks_get_avoid_value'} : {opcode: 'aimech_get_avoid_value'};
        const portMenu = board ? 'aiblocks_iicport' :
            usesRawIo ? 'minihexa_io_single_port' :
            this.context.variant === 'hiwonder-dev-port-aidoggy' ? 'aidoggy_iicport' : 'aimech_iicport';
        const block = {
            opcode,
            blockType: "Boolean",
            disableMonitor: true,
            ...(usesRawIo ? {hideFromPalette: true} : {}),
            text: this.context.t('block.aimech_get_avoid_value'),
            blockIconURI: this.context.blockIcon,
            arguments: {
                PORT: {
                    type: "string",
                    defaultValue: this.context.defaultPort(opcode, 'PORT'),
                    menu: portMenu,
                    literal: true
                }
            }
        };
        return {
            id: "sensor",
            name: this.context.name,
            color1: "#7B68EE",
            color2: "#7B68EE",
            color3: "#7B68EE",
            menus: {
                [portMenu]: (this.context.hasPorts ? this.context.portMenu() : {acceptReporters: false, items: [{text: 'A', value: '1'}]}),
                ...(usesRawIo ? {aimech_iicport: (this.context.ports('IIC').length ? this.context.portMenu('IIC') : {acceptReporters: false, items: [{text: 'A', value: '1'}]})} : {})
            },
            blocks: [
                {
                    subCategory: this.context.name
                },
                ...(usesRawIo ? [{...block, opcode: "minihexa_get_avoid_value", hideFromPalette: false}] : []),
                block
            ]
        };
    }

    // 仅使用积木时收集初始化；对象名、端口字面值及生成接口保持旧工程语义。
    getPython () {
        const usesRawIo = this.usesRawIo();
        if (this.context.variant === 'hiwonder-iic') {
            return {aiblocks_get_avoid_value: {
                template: 'ir_{PORT}.read_state()', imports: ['import Hiwonder_IIC'],
                variables: ['iic = Hiwonder_IIC.IIC()', 'ir_{PORT} = Hiwonder_IIC.DEV_IR(iic,{PORT})']
            }};
        }
        const rule = {
            template: usesRawIo ? "avoid_{PORT}.read()" : "ir_{PORT}.read_state()",
            imports: ["import Hiwonder_DEV"],
            variables: [usesRawIo ? "avoid_{PORT} = Hiwonder_DEV.DEV_IR({PORT})" :
                "ir_{PORT} = Hiwonder_DEV.DEV_IR(Hiwonder_DEV.Port({PORT}))"]
        };
        return usesRawIo ? {minihexa_get_avoid_value: rule, aimech_get_avoid_value: rule} :
            {aimech_get_avoid_value: rule};
    }
}

module.exports = InfraredSensorBlocks;
