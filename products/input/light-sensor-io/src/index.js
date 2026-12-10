// IO接口光敏传感器：仅面向 AiDoggy 的 IO 端口 E/F（5/6），与 IIC 光敏传感器区分外设对象。

class LightSensorIoBlocks {
    constructor (context) {
        this.context = context;
    }

    // 仅允许 AiDoggy IO 端口适配，避免与其他主控的 IIC/DEV 光敏传感器混用。
    checkVariant () {
        if (this.context.variant !== 'hiwonder-dev-io-aidoggy') {
            throw new Error('input/light-sensor-io: 未支持的主控适配 ' + this.context.variant);
        }
    }

    getInfo () {
        this.checkVariant();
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
                    opcode: 'aidoggy_read_light',
                    blockType: 'reporter',
                    text: this.context.t('block.aidoggy_read_light'),
                    disableMonitor: true,
                    blockIconURI: this.context.blockIcon,
                    arguments: {
                        PORT: {
                            type: 'string',
                            menu: 'aidoggy_io_port',
                            defaultValue: this.context.defaultPort('aidoggy_read_light', 'PORT'),
                            literal: true
                        }
                    }
                }
            ],
            menus: {
                aidoggy_io_port: this.context.portMenu('IO')
            }
        };
    }

    // IO 读取按端口创建独立对象，E/F 同时使用不会互相覆盖。
    getPython () {
        this.checkVariant();
        return {
            aidoggy_read_light: {
                imports: ['import Hiwonder_DEV'],
                variables: ['light_{PORT} = Hiwonder_DEV.DEV_LIGHT_IO(Hiwonder_DEV.Port({PORT}))'],
                template: 'light_{PORT}.read()'
            }
        };
    }
}

module.exports = LightSensorIoBlocks;
