# 3 分钟制作第一个 WonderLab 积木包

不需要安装 Node.js、TypeScript 或任何命令行工具，只需记事本或任意编辑器即可完成。

## 1. 创建目录与 2 个文件

新建一个文件夹 `hello-text/`（名称仅用小写字母、数字和连字符）：

```text
hello-text/
├── config.json
└── src/
    └── index.js
```

### `config.json`（仅 3 个必填字段，省略 `support` 默认适配全部主控）

```json
{
  "id": "hello-text",
  "name": "问候积木",
  "version": "1.0.0"
}
```

### `src/index.js`（纯 JavaScript 类）

```js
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
                    text: '打印问候语 [NAME]',
                    arguments: {
                        NAME: {type: 'string', defaultValue: 'WonderLab'}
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
```

## 2. 右键压缩成 ZIP

在文件管理器中直接**右键 `hello-text` 文件夹 → 压缩为 ZIP 文件**（例如 `hello-text.zip`）。

> 无论是选中文件夹右键压缩（带一层 `hello-text/` 目录），还是进入文件夹全选内部文件压缩（根目录直接是 `config.json`），WonderLab 均自动识别。

## 3. 导入 WonderLab

1. 打开 WonderLab 桌面端，进入「扩展中心 → 用户拓展 → 导入本地拓展」。
2. 选择刚刚压缩的 `hello-text.zip`。
3. 积木会立即出现在左侧积木栏，拖拽后右侧即可实时生成 Python 代码。

## 下一步

- 需要适配主控板端口（IIC / IO 自动跟随当前主控）、指定支持的 `support` 主控列表或多语言、图标？查看 [标准包目录与 API 规范](package-spec.md) 与 [硬件传感器模板](examples/my-iic-sensor)。
- 需要生成 `import`、初始化变量或辅助函数？查看 [Python 代码生成指南](python-codegen.md)。
