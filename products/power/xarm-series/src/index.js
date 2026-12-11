// 机械臂作者入口：集中维护积木、四语文案与按需 Python 依赖。

class SerialArmBlocks {
    constructor (context) {
        this.context = context;
    }

    getInfo () {
        return {
            id: "actuator",
            name: this.context.name,
            color1: "#2D87C9",
            color2: "#2D87C9",
            color3: "#2D87C9",
            menus: {
                arm_3dof: {
                    acceptReporters: false,
                    items: [
                        {
                            text: this.context.t('menu.arm_3dof.0'),
                            value: "0"
                        },
                        {
                            text: this.context.t('menu.arm_3dof.1'),
                            value: "1"
                        }
                    ]
                }
            },
            blocks: [
                {
                    subCategory: this.context.t('group.arm')
                },
                {
                    opcode: "aimech_3dof_arm_init",
                    blockType: "command",
                    text: this.context.t('block.aimech_3dof_arm_init'),
                    blockIconURI: this.context.blockIcon,
                    arguments: {
                        ARM: {
                            type: "string",
                            defaultValue: "0",
                            menu: "arm_3dof",
                            literal: true
                        },
                        VALUE1: {
                            type: "number",
                            defaultValue: 55
                        },
                        VALUE2: {
                            type: "number",
                            defaultValue: 76
                        },
                        VALUE3: {
                            type: "number",
                            defaultValue: 27
                        },
                        VALUE4: {
                            type: "number",
                            defaultValue: 120
                        }
                    }
                },
                {
                    opcode: "aimech_3dof_arm_move",
                    blockType: "command",
                    text: this.context.t('block.aimech_3dof_arm_move'),
                    blockIconURI: this.context.blockIcon,
                    arguments: {
                        VALUE1: {
                            type: "number",
                            defaultValue: 0
                        },
                        VALUE2: {
                            type: "number",
                            defaultValue: 0
                        },
                        VALUE3: {
                            type: "number",
                            defaultValue: 0
                        },
                        VALUE4: {
                            type: "number",
                            defaultValue: 1000
                        }
                    }
                }
            ]
        };
    }

    // 仅初始化积木收集对象，读取和运动不隐式初始化。
    getPython () {
        return {
            aimech_3dof_arm_init: {
                template: "",
                imports: [
                    "import Hiwonder"
                ],
                variables: [
                    "dof3Arm = Hiwonder.Arm_3DOF({VALUE1},{VALUE2},{VALUE3},{VALUE4},{ARM})"
                ]
            },
            aimech_3dof_arm_move: {
                template: "dof3Arm.move_to_yz({VALUE1},{VALUE2},{VALUE3},{VALUE4})",
                imports: [
                    "import Hiwonder"
                ]
            }
        };
    }
}

module.exports = SerialArmBlocks;
