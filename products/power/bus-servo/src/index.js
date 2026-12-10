// 总线舵机作者入口：积木、集中四语与 Python 在同一文件维护。

class BusServoBlocks {
    constructor (context) {
        this.context = context;
    }

    checkVariant () {
        if (this.context.variant !== 'hiwonder') throw new Error('power/bus-servo: 未支持的主控适配 ' + this.context.variant);
    }

    getInfo () {
        this.checkVariant();
        return {
            id: "actuator",
            name: this.context.name,
            color1: "#2D87C9",
            color2: "#2D87C9",
            color3: "#2D87C9",
            menus: {

            },
            blocks: [
                {
                    subCategory: this.context.name
                },
                {
                    opcode: "set_bus_servo",
                    blockType: "command",
                    text: this.context.t('block.set_bus_servo'),
                    blockIconURI: this.context.blockIcon,
                    arguments: {
                        SERVO: {
                            type: "number",
                            defaultValue: 1
                        },
                        POS: {
                            type: "slider1000",
                            defaultValue: 0
                        },
                        TIME: {
                            type: "number",
                            defaultValue: 100
                        }
                    }
                },
                {
                    opcode: "set_bus_servo_motor_speed",
                    blockType: "command",
                    text: this.context.t('block.set_bus_servo_motor_speed'),
                    blockIconURI: this.context.blockIcon,
                    arguments: {
                        SERVO: {
                            type: "number",
                            defaultValue: 1
                        },
                        SPEED: {
                            type: "slider1000p",
                            defaultValue: 200
                        }
                    }
                },
                {blockType: 'separator'},
                {
                    opcode: "load_bus_servo",
                    blockType: "command",
                    text: this.context.t('block.load_bus_servo'),
                    blockIconURI: this.context.blockIcon,
                    arguments: {
                        SERVO: {
                            type: "number",
                            defaultValue: 1
                        }
                    }
                },
                {
                    opcode: "unload_bus_servo",
                    blockType: "command",
                    text: this.context.t('block.unload_bus_servo'),
                    blockIconURI: this.context.blockIcon,
                    arguments: {
                        SERVO: {
                            type: "number",
                            defaultValue: 1
                        }
                    }
                },
                {blockType: 'separator'},
                {
                    opcode: "get_bus_servo_pos",
                    blockType: "reporter",
                    disableMonitor: true,
                    text: this.context.t('block.get_bus_servo_pos'),
                    blockIconURI: this.context.blockIcon,
                    arguments: {
                        SERVO: {
                            type: "number",
                            defaultValue: 1
                        }
                    }
                }
            ]
        };
    }

    // 按使用积木收集共享总线设备，生成器负责去重。
    getPython () {
        this.checkVariant();
        return {
            set_bus_servo: {
                template: "busservos.run({SERVO},{POS},{TIME})",
                imports: [
                    "import Hiwonder"
                ],
                variables: [
                    "busservos = Hiwonder.BusServo()"
                ]
            },
            set_bus_servo_motor_speed: {
                template: "busservos.set_mode({SERVO},1,{SPEED})",
                imports: [
                    "import Hiwonder"
                ],
                variables: [
                    "busservos = Hiwonder.BusServo()"
                ]
            },
            load_bus_servo: {
                template: "busservos.load({SERVO})",
                imports: [
                    "import Hiwonder"
                ],
                variables: [
                    "busservos = Hiwonder.BusServo()"
                ]
            },
            unload_bus_servo: {
                template: "busservos.unload({SERVO})",
                imports: [
                    "import Hiwonder"
                ],
                variables: [
                    "busservos = Hiwonder.BusServo()"
                ]
            },
            get_bus_servo_pos: {
                template: "busservos.get_position({SERVO})",
                imports: [
                    "import Hiwonder"
                ],
                variables: [
                    "busservos = Hiwonder.BusServo()"
                ]
            }
        };
    }
}

module.exports = BusServoBlocks;
