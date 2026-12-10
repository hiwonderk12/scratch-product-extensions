class HelloTextBlocks {
    constructor (context) {
        this.context = context;
    }

    getInfo () {
        return {
            color1: '#4C97FF',
            blocks: [
                {
                    opcode: 'say_hello',
                    blockType: 'command',
                    text: this.context.t('block.say_hello'),
                    arguments: {
                        NAME: {
                            type: 'string',
                            defaultValue: 'WonderLab'
                        }
                    }
                }
            ]
        };
    }

    getPython () {
        return {
            say_hello: {
                template: 'print("Hello,", {NAME})'
            }
        };
    }
}

module.exports = HelloTextBlocks;
