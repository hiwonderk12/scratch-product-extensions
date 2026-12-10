# 手动打包与 WonderLab 导入指南

WonderLab 原生支持直接导入标准自包含包 ZIP，**无需任何打包 CLI 或编译步骤**。

## 1. 手动右键打包

支持以下两种 ZIP 结构，任选其一即可：

- **方式 A（推荐，最省事）**：直接右键拓展包文件夹（例如 `my-iic-sensor/`）→「压缩为 ZIP 文件」。生成的 ZIP 内部会带一层顶层目录 `my-iic-sensor/config.json`，WonderLab 会自动识别并剥离该顶层目录。
- **方式 B（平铺压缩）**：进入拓展包目录内部，全选 `config.json`、`src/`、`assets/`（主控包另含 `support.json`）→「压缩为 ZIP 文件」。

> macOS 压缩自动带入的 `__MACOSX/`、`.DS_Store` 以及 Windows 的 `Thumbs.db` 会被自动忽略。
> 请勿将多个拓展包嵌套打进同一个 ZIP，也不要把两层以上目录压进 ZIP。

## 2. 在 WonderLab 中导入

1. 打开 WonderLab，点击底部「添加扩展」。
2. 切换到「用户拓展」页签，点击「导入本地拓展」，选择 `.zip` 文件。
3. 导入成功后，拓展包会自动缓存在本地，重启软件后离线可用，且支持从软件中再次导出备份。

## 3. 常见错误排查

| 错误提示 | 原因与解决方法 |
| - | - |
| `标准包缺少 config.json` / 未识别为有效拓展包 | 检查 ZIP 根目录（或单层子目录内）是否存在 `config.json`，避免多套了两层文件夹 |
| `标准包 id 无效` | `id` 仅允许小写字母、数字和连字符（如 `my-sensor`），官方包格式为 `<category>/<slug>` |
| `标准包已取消 type 字段` | 删除 `config.json` 中的 `type`，改用 `portType`（传感器默认 `IIC` 可省略） |
| `原生包缺少文件：src/index.js` | 确认 `src/index.js` 路径拼写正确且已打包进 ZIP |
| 导入后端口下拉为空 | 当前未选中带对应接口的主控板（如在无 `IO` 接口的主控上加载了 `portType: "IO"` 模块） |
| 切换主控后提示当前主控不支持该模块 | 检查 `config.json` 中的 `support` 数组是否包含目标主控短 id；若希望所有主控通用，直接省略 `support` 字段即可 |
