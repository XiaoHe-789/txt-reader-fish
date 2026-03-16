# Txt Fish - 状态栏小说阅读器

[![Version](https://img.shields.io/badge/version-1.0.0-blue.svg)](https://marketplace.visualstudio.com/items?itemName=yourname.txt-fish)
[![License](https://img.shields.io/badge/license-MIT-green.svg)](LICENSE)

在枯燥的代码海洋中，偷偷摸鱼阅读你的txt小说 🐟

## 简介

Txt Fish 是基于原本txt-statusbar-reader插件的改进版，由于原本插件的作者失踪，只好重写了一个。

本插件一个为程序员打造的摸鱼神器！它能在 VSCode 的状态栏显示指定的 txt 文件内容，让你在工作间隙偷偷看小说而不被察觉。双击状态栏即可弹出功能菜单，单击则向下翻页，轻松实现摸鱼自由。

## 特性

- 🎯 **状态栏显示** - 小说内容直接显示在状态栏，低调不显眼
- 📚 **多文件支持** - 自动识别文件夹下所有 txt 文件，支持切换
- 🔖 **阅读进度保存** - 自动保存上次阅读位置，重启 VSCode 后自动恢复
- 📏 **自定义行长** - 支持设置每行显示的字符长度（10-200字符）
- 🎨 **对齐方式** - 支持左对齐、居中对齐、右对齐
- 📑 **章节跳转** - 支持按关键词跳转到指定章节
- ⚡ **快速配置** - 通过菜单快速修改配置，无需手动编辑 settings.json
- 🔄 **自动刷新** - 文件被修改时自动重新加载

## 🚀 使用方法

### 基础操作

- **单击状态栏** - 向下翻一行（按设置的步长翻页）
- **双击状态栏** - 打开功能菜单

### 功能菜单选项

| 选项 | 功能说明 |
|------|---------|
| 🪄 跳转到章节 | 输入章节关键词快速跳转 |
| 📑 切换txt文件 | 选择要阅读的txt文件 |
| ⬅️ 上一个txt文件 | 切换到上一个txt文件 |
| ➡️ 下一个txt文件 | 切换到下一个txt文件 |
| ⚙️ 设置翻页步长 | 设置单击翻页的行数（1/5/10/20） |
| 📐 切换对齐方式 | 切换左/中/右对齐 |
| 🔧 修改插件配置 | 快速修改文件路径、行长等配置 |

## ⚙️ 配置项

通过 VSCode 设置搜索 `txtFish` 即可配置：

| 配置项 | 类型 | 默认值 | 描述 |
|--------|------|--------|------|
| `txtFish.folderPath` | string | `C:\readTxt` | txt文件所在文件夹路径 |
| `txtFish.maxLineLength` | number | `60` | 每行最大字符长度（10-200） |
| `txtFish.alignment` | string | `center` | 对齐方式：`left`/`center`/`right` |
| `txtFish.overallLength` | number | `140` | 状态栏总长度（一般无需修改） |

## 💡 使用技巧

1. **快速修改文件夹路径**：通过菜单 `🔧 修改插件配置` → `📁 修改文件路径` 快速选择文件夹
2. **跨文件阅读**：一本小说读完可无缝切换到下一本
3. **自定义步长**：如果觉得单击翻一行太慢，可以设置步长为5/10/20
4. **章节导航**：输入"第X章"可快速跳转，支持中文数字和阿拉伯数字

## 📝 命令列表

Txt Fish 注册了以下命令，你也可以通过命令面板（Ctrl+Shift+P）使用：

- `txtFish.statusClick` - 单击/双击状态栏处理
- `txtFish.nextLine` - 下一行
- `txtFish.previousLine` - 上一行  
- `txtFish.showMenu` - 显示功能菜单
- `txtFish.openSettings` - 打开设置
- `txtFish.editConfig` - 快速修改配置
- `txtFish.changeAlignment` - 切换对齐方式
- `txtFish.switchToPrevFile` - 上一个文件
- `txtFish.switchToNextFile` - 下一个文件
- `txtFish.selectTxtFile` - 选择文件
- `txtFish.clearStatusBar` - 清空状态栏
- `txtFish.restoreStatusBar` - 恢复状态栏

## 🔧 常见问题

**Q: 状态栏不显示内容怎么办？**  
A: 检查配置的文件夹路径是否存在，以及文件夹内是否有 txt 文件。

**Q: 如何修改阅读进度？**  
A: 插件会自动保存阅读进度，你也可以通过单击/双击状态栏手动调整。

**Q: 支持中文文件名吗？**  
A: 完全支持，文件列表会按中文排序。

## 📌 注意事项

- 请确保文件夹路径存在且有读取权限
- 大文件读取可能会稍有延迟，建议将小说分章存储
- 状态栏长度有限，建议每行字符数设置在 60 左右以获得最佳体验

## 🤝 贡献

欢迎支持本插件前身：[txt-statusbar-reader](https://marketplace.visualstudio.com/items?itemName=jdx-plugin-01.txt-statusbar-reader)

欢迎提交 Issue 和 PR！

## 📄 许可证

[MIT License](LICENSE)

---

**摸鱼愉快！** 🐟