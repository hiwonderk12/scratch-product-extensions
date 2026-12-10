// 本模块在同一入口维护积木、菜单、集中四语和 Python 生成规则。

class ImuSensorBlocks {
    constructor (context) {
        this.context = context;
    }

    // 驱动由库配置选择；拒绝未知适配，避免仅更换端口却调用错误 SDK。
    adapter () {
        if (this.context.variant === 'hiwonder-iic') {
            return {opcode: 'aiblocks_imu_init', portMenu: 'aiblocks_iicport', board: true};
        }
        if (this.context.variant === 'hiwonder-dev-port') {
            return {opcode: 'aimech_imu_init', portMenu: 'aimech_iicport', board: false};
        }
        throw new Error('input/imu-sensor: 未知适配 ' + this.context.variant);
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
                euler_element: {
                    items: [
                        {
                            text: this.context.t('menu.euler_element.0'),
                            value: "0"
                        },
                        {
                            text: this.context.t('menu.euler_element.1'),
                            value: "1"
                        },
                        {
                            text: this.context.t('menu.euler_element.2'),
                            value: "2"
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
                    text: this.context.t('block.aimech_imu_init'),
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
                    opcode: "get_euler_angle_element_value",
                    blockType: "reporter",
                    disableMonitor: true,
                    text: this.context.t('block.get_euler_angle_element_value'),
                    arguments: {
                        VALUE: {
                            type: "string",
                            defaultValue: "0",
                            menu: "euler_element",
                            literal: true
                        }
                    },
                    blockIconURI: this.context.blockIcon
                },
                {
                    opcode: "get_euler_angle",
                    blockType: "reporter",
                    disableMonitor: true,
                    text: this.context.t('block.get_euler_angle'),
                    arguments: {},
                    blockIconURI: this.context.blockIcon
                },
                {
                    opcode: "get_euler_angle_element",
                    blockType: "reporter",
                    disableMonitor: true,
                    text: this.context.t('block.get_euler_angle_element'),
                    arguments: {
                        VALUE: {
                            type: "string",
                            defaultValue: "0",
                            menu: "euler_element",
                            literal: true
                        }
                    },
                    blockIconURI: this.context.blockIcon
                }
            ]
        };
    }

    // 显式初始化使用 imu_sensor，不覆盖主控 imu；轴选择 reporter 只输出索引。
    getPython () {
        const {opcode, board} = this.adapter();
        return {
            [opcode]: {
                template: "",
                imports: [
                    board ? "import Hiwonder_IIC" : "import Hiwonder_DEV"
                ],
                variables: [
                    ...(board ? ["iic = Hiwonder_IIC.IIC()"] : []),
                    board ? "imu_sensor = Hiwonder_IIC.DEV_IMU(iic,{PORT})" :
                        "imu_sensor = Hiwonder_DEV.DEV_IMU(Hiwonder_DEV.Port({PORT}))"
                ]
            },
            get_euler_angle_element_value: {
                template: "imu_sensor.read_euler()[{VALUE}]"
            },
            get_euler_angle: {
                template: "imu_sensor.read_euler()"
            },
            get_euler_angle_element: {
                template: "{VALUE}"
            }
        };
    }
}

module.exports = ImuSensorBlocks;
