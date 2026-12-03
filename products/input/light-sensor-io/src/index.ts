// IO接口光敏传感器：仅面向 AiDoggy 的 IO 端口 E/F（5/6），与 IIC 光敏传感器区分外设对象。
import type {ExtensionContext, ExtensionInfo, NativeExtension, PythonTemplate} from '../../../../tools/sdk';

import locale0 from './locales/zh-cn.json';
import locale1 from './locales/en.json';
import locale2 from './locales/zh-tw.json';
import locale3 from './locales/ko.json';

export const messages = {
    'zh-cn': locale0,
    en: locale1,
    'zh-tw': locale2,
    ko: locale3
} as const;

export const product = {
    name: 'product.name',
    supportedLocales: [
        'zh-cn',
        'en',
        'zh-tw',
        'ko'
    ]
} as const;

export default class LightSensorIoBlocks implements NativeExtension {
    constructor (private readonly context: ExtensionContext) {}

    // 仅允许 AiDoggy IO 端口适配，避免与其他主控的 IIC/DEV 光敏传感器混用。
    private checkVariant (): void {
        if (this.context.variant !== 'hiwonder-dev-io-aidoggy') {
            throw new Error('input/light-sensor-io: 未支持的主控适配 ' + this.context.variant);
        }
    }

    getInfo (): ExtensionInfo {
        this.checkVariant();
        return {
            id: 'sensor',
            name: this.context.t(product.name),
            color1: '#7B68EE',
            color2: '#7B68EE',
            color3: '#7B68EE',
            blocks: [
                {
                    subCategory: this.context.t(product.name)
                },
                {
                    opcode: 'aidoggy_read_light',
                    blockType: 'reporter',
                    text: this.context.t('block.aidoggy_read_light'),
                    disableMonitor: true,
                    blockIconURI: this.context.asset('assets/light.svg'),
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
                aidoggy_io_port: {
                    acceptReporters: false,
                    items: [
                        {text: 'E', value: '5'},
                        {text: 'F', value: '6'}
                    ]
                }
            }
        };
    }

    // IO 读取按端口创建独立对象，E/F 同时使用不会互相覆盖。
    getPython (): Record<string, PythonTemplate> {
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
