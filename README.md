# WonderLab 积木拓展库

WonderLab 标准自包含积木拓展包仓库（纯 JS / JSON，**免 Node、免 TypeScript、免构建**）。

任意产品目录或自定义拓展目录**直接右键压缩成 ZIP**，即可在 WonderLab 中导入使用，或直接上传至后台分发。当前支持 **Python** 代码生成。

## 3 分钟快速开始

想制作自己的第一个自定义积木包？只需准备 2 个文件（3 行 `config.json` + 20 行 `src/index.js`），右键压缩即可导入 WonderLab：

- 新手入门：[3 分钟快速开始](docs/quick-start.md)
- 直接拷贝模板：
  - [纯软件极简模板 (`docs/examples/hello-text`)](docs/examples/hello-text)
  - [硬件 IIC 传感器模板 (`docs/examples/my-iic-sensor`)](docs/examples/my-iic-sensor)

## 目录结构

```text
products/
├── robots/          # 机器人主控包（config.json + support.json 声明自身端口与默认驱动 + src/index.js）
├── controllers/     # 积木主控板包（config.json + support.json 声明自身端口与默认驱动 + src/index.js）
├── input/           # 输入传感器包（config.json 声明 support 主控列表与按主控 overrides，默认 portType: "IIC"）
├── output/          # 输出/显示模块包（config.json 声明 support 主控列表，默认 portType: "IIC"）
├── power/           # 动力/执行器模块包（config.json 声明 support 主控列表）
└── communication/   # 通信模块包（config.json 声明 support 主控列表）
```

每个子目录都是完全独立的标准拓展包，新增模块只需在自身 `config.json` 声明支持的主控列表即可生效，**无需修改任何主控包**，也不依赖外部总表或构建脚本。

## 文档导航

- [3 分钟快速开始](docs/quick-start.md)：零基础制作并导入第一个自定义积木包
- [标准包目录与 API 规范](docs/package-spec.md)：`config.json`、`support.json`、固定资产与 `context` 上下文参考
- [Python 代码生成指南](docs/python-codegen.md)：`template`、`imports`、`variables`、`functions` 与占位符格式化器
- [手动打包与导入指南](docs/packaging-and-import.md)：右键压缩 ZIP 规则、WonderLab 导入与常见问题排查
