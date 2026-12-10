// 270°积木舵机：仅在 AiDoggy 上开放 PWM 角度控制，使用内联通道菜单与四语文案。

class Servo270Blocks {
    constructor (context) {
        this.context = context;
    }

    checkVariant () {
        if (this.context.variant !== 'hiwonder-aidoggy') {
            throw new Error('power/servo-270: 未支持的主控适配 ' + this.context.variant);
        }
    }

    // S1/S2/全部为直连PWM通道协议，不读取IIC端口表。
    getInfo () {
        this.checkVariant();
        return {
            id: "actuator",
            name: this.context.name,
            color1: "#2D87C9",
            color2: "#2D87C9",
            color3: "#2D87C9",
            menus: {
                aidoggy_servo: {
                    acceptReporters: false,
                    items: [
                        {text: "P1", value: "1"},
                        {text: "P2", value: "2"},
                        {text: this.context.t('menu.aidoggy_servo.0'), value: "0"}
                    ]
                }
            },
            blocks: [
                {
                    subCategory: this.context.name
                },
                {
                    opcode: "aidoggy_set_servo270_angle_time",
                    blockType: "command",
                    text: this.context.t('block.aidoggy_set_servo270_angle_time'),
                    blockIconURI: this.context.blockIcon,
                    arguments: {
                        SERVO: {
                            type: "string",
                            menu: "aidoggy_servo",
                            defaultValue: "1",
                            literal: true
                        },
                        ANGLE: {
                            type: "slider270",
                            defaultValue: 135
                        },
                        TIME: {
                            type: "number",
                            defaultValue: 500
                        }
                    }
                }
            ]
        };
    }

    // 使用 AiDoggy 主对象输出 270° 舵机控制语句，与主控共享 Hiwonder.AIDoggy() 去重初始化。
    getPython () {
        this.checkVariant();
        return {
            aidoggy_set_servo270_angle_time: {
                template: "aidoggy.set_pwm_servo_angle({SERVO}, {ANGLE}, {TIME}, 270)",
                imports: [
                    "import Hiwonder"
                ],
                variables: [
                    "aidoggy = Hiwonder.AIDoggy()"
                ]
            }
        };
    }
}

module.exports = Servo270Blocks;
