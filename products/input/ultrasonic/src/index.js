// 本模块在同一入口维护积木、菜单、集中四语和 Python 生成规则。

class UltrasonicBlocks {
    constructor (context) {
        this.context = context;
    }

    // 驱动由库配置选择；拒绝未知适配，避免仅更换端口却调用错误 SDK。
    checkAdapter () {
        if (this.context.variant !== 'hiwonder-port') {
            throw new Error('input/ultrasonic: 未知适配 ' + this.context.variant);
        }
    }

    getInfo () {
        this.checkAdapter();
        return {
            id: "sensor",
            name: this.context.name,
            color1: "#7B68EE",
            color2: "#7B68EE",
            color3: "#7B68EE",
            menus: {
                ultra_port: {
                    acceptReporters: false,
                    items: [
                        {text: '2', value: '2'},
                        {text: '6', value: '6'},
                        {text: '8', value: '8'}
                    ]
                }
            },
            blocks: [
                {
                    subCategory: this.context.name
                },
                {
                    opcode: "get_ultrasonic_distance",
                    blockType: "reporter",
                    disableMonitor: true,
                    text: this.context.t('block.get_ultrasonic_distance'),
                    arguments: {
                        ULTRA_PORT: {
                            type: "string",
                            defaultValue: this.context.defaultPort('get_ultrasonic_distance', 'ULTRA_PORT'),
                            menu: "ultra_port",
                            literal: true
                        }
                    },
                    blockIconURI: this.context.blockIcon
                }
            ]
        };
    }

    // 按使用端口生成独立 sonar_PORT 对象，不覆盖显式初始化的 LED sonar。
    getPython () {
        this.checkAdapter();
        return {
            get_ultrasonic_distance: {
                template: "sonar_{ULTRA_PORT}.read()",
                imports: [
                    "import Hiwonder"
                ],
                variables: [
                    "sonar_{ULTRA_PORT} = Hiwonder.Sonar(Hiwonder.Port({ULTRA_PORT}))"
                ]
            }
        };
    }
}

module.exports = UltrasonicBlocks;
