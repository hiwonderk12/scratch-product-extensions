// 脑控通信作者入口：维护脑控初始化与方向指令判断积木、集中四语及 Python 规则。

class BrainBlocks {
    constructor (context) {
        this.context = context;
    }

    checkVariant () {
        if (this.context.variant !== 'brain') {
            throw new Error('communication/brain: 未支持的主控适配 ' + this.context.variant);
        }
    }

    getInfo () {
        this.checkVariant();
        return {
            id: 'communication',
            name: this.context.name,
            color1: '#EE799F',
            color2: '#EE799F',
            color3: '#EE799F',
            menus: {
                headbandoriention: {
                    acceptReporters: false,
                    items: [
                        {
                            text: this.context.t('menu.up'),
                            value: '1'
                        },
                        {
                            text: this.context.t('menu.down'),
                            value: '2'
                        },
                        {
                            text: this.context.t('menu.left'),
                            value: '3'
                        },
                        {
                            text: this.context.t('menu.right'),
                            value: '4'
                        },
                        {
                            text: this.context.t('menu.launch'),
                            value: '5'
                        },
                        {
                            text: this.context.t('menu.stop'),
                            value: '6'
                        }
                    ]
                }
            },
            blocks: [
                {
                    subCategory: this.context.t('group.brain')
                },
                {
                    opcode: 'brain_init',
                    blockType: 'command',
                    text: this.context.t('block.brain_init'),
                    arguments: {
                        VALUE: {
                            type: 'number',
                            defaultValue: 9600
                        }
                    }
                },
                {
                    opcode: 'brain_oriention',
                    blockType: 'Boolean',
                    disableMonitor: true,
                    text: this.context.t('block.brain_oriention'),
                    arguments: {
                        ORIENTION: {
                            type: 'string',
                            defaultValue: '1',
                            menu: 'headbandoriention',
                            literal: true
                        }
                    }
                }
            ]
        };
    }

    // 仅初始化积木按波特率创建 headband 对象（沿用 1.4.0 Hiwonder.HEADBAND 接口）；指令读取不隐式初始化。
    getPython () {
        this.checkVariant();
        return {
            brain_init: {
                template: '',
                imports: [
                    'import Hiwonder'
                ],
                variables: [
                    'headband = Hiwonder.HEADBAND({VALUE})'
                ]
            },
            brain_oriention: {
                template: "headband.read_data() == b'{ORIENTION}'"
            }
        };
    }
}

module.exports = BrainBlocks;
