# Python 代码生成指南

在 `src/index.js` 中实现 `getPython()` 方法，返回一个以 `opcode` 为键的模板映射对象。

## 1. 模板结构

```js
getPython () {
    return {
        read_distance: {
            imports: ['import Hiwonder_DEV'],
            variables: ['sonar_{PORT} = Hiwonder_DEV.DEV_Sonar(Hiwonder_DEV.Port({PORT}))'],
            functions: [],
            template: 'sonar_{PORT}.get_distance()'
        }
    };
}
```

| 字段 | 类型 | 说明 |
| - | - | - |
| `template` | `string` | 积木主体生成的 Python 代码（初始化类积木可为空字符串 `""`） |
| `imports` | `string[]` | 自动提升并去重写入文件顶部的 `import` 语句 |
| `variables` | `string[]` | 自动提升并去重写入顶部初始化区的对象/变量声明（同样支持 `{ARG}` 占位符） |
| `functions` | `string[]` | 自动提升并去重写入顶部的辅助函数定义 |
| `templateSelector` | `{ arg: string, cases: Record<string, string>, default?: string }` | 按指定参数的字面值动态选择不同模板 |
| `indent` | `number` | 多行语句的额外缩进层级 |

## 2. 占位符与格式化器

在 `template`、`imports`、`variables` 中用 `{参数名}` 引用积木参数：

- `{PORT}`：插入参数原始值（菜单参数加 `literal: true` 时为裸值如 `1`，普通字符串参数自动加引号）
- `{COLOR.rgb}` / `{COLOR.r}` / `{COLOR.g}` / `{COLOR.b}`：从颜色参数提取 RGB 三元组或单通道数值
- `{MATRIX.bitmap}`：将 `led_matrix` 点阵控件值转为 Python 位图字节序列

## 3. 跨主控差异写法

根据当前主控 `this.context.board`、接口类型 `this.context.portType` 或端口可用性 `this.context.hasPorts` 返回不同 Python 代码：

```js
getPython () {
    if (this.context.board === 'aiblocksboard') {
        return {
            init_sensor: {
                template: '',
                imports: ['import Hiwonder_IIC'],
                variables: [
                    'iic = Hiwonder_IIC.IIC()',
                    'sensor = Hiwonder_IIC.MySensor(iic, {PORT})'
                ]
            }
        };
    }
    if (!this.context.hasPorts) {
        return {
            init_sensor: {
                template: '',
                imports: ['import Hiwonder_DEV'],
                variables: ['sensor = Hiwonder_DEV.MySensor()']
            }
        };
    }
    return {
        init_sensor: {
            template: '',
            imports: ['import Hiwonder_DEV'],
            variables: ['sensor = Hiwonder_DEV.MySensor(Hiwonder_DEV.Port({PORT}))']
        }
    };
}
```
