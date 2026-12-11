class MyIicSensorBlocks {
    constructor (context) {
        this.context = context;
    }

    getInfo () {
        return {
            color1: '#7B68EE',
            menus: {
                PORT: this.context.portMenu('IIC')
            },
            blocks: [
                {
                    opcode: 'read_value',
                    blockType: 'reporter',
                    blockIconURI: this.context.blockIcon,
                    text: this.context.t('block.read_value'),
                    arguments: {
                        PORT: {
                            type: 'string',
                            defaultValue: this.context.defaultPort(),
                            menu: 'PORT',
                            literal: true
                        }
                    }
                }
            ]
        };
    }

    getPython () {
        if (this.context.board === 'aiblocksboard') {
            return {
                read_value: {
                    imports: ['import Hiwonder_IIC'],
                    variables: [
                        'iic = Hiwonder_IIC.IIC()',
                        'my_sensor_{PORT} = Hiwonder_IIC.MySensor(iic, {PORT})'
                    ],
                    template: 'my_sensor_{PORT}.read()'
                }
            };
        }
        return {
            read_value: {
                imports: ['import Hiwonder_DEV'],
                variables: [
                    'my_sensor_{PORT} = Hiwonder_DEV.MySensor(Hiwonder_DEV.Port({PORT}))'
                ],
                template: 'my_sensor_{PORT}.read()'
            }
        };
    }
}

module.exports = MyIicSensorBlocks;
