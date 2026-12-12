# CCMake-VSCode

> CCMake在VSCode上的语法支持

## Crystal Cluster Make，水晶簇的内部项目管理器

项目链接：[CCMake](https://github.com/CrystalClusters/CCMake)

本项目以 VSCode 插件形式提供该脚本语言在 VSCode 上的语法支持。

CCMake Language Support 为 CCMake 的两种独立语言提供 VS Code 语言注册、词法级 TextMate 高亮、语言配置和代码片段。当前 `0.1.0` 版本不包含 LSP、语义分析、编译器诊断、自动补全或构建执行功能。

## 支持的语言

| 语言      | 文件扩展名 | VS Code Language ID | TextMate 作用域    |
| --------- | ---------- | ------------------- | ------------------ |
| CCMake MC | `.mc`      | `ccmake-mc`         | `source.ccmake.mc` |
| CCMake MK | `.mk`      | `ccmake-mk`         | `source.ccmake.mk` |

MC 和 MK 的语言配置、语法和行为彼此独立。MC 是声明式配置格式；MK 是带固定 `main` 入口、按源码顺序执行动作的脚本语言。

## 安装

当前 `0.1.0` 尚未发布到 Visual Studio Marketplace。可先通过生成的 VSIX 安装：

```bash
npm run package
code --install-extension ccmake-language-support-0.1.0.vsix
```

安装后不需要 Extension Development Host，普通 VS Code 窗口即可加载 MC/MK grammar、语言配置和 snippets。要求 VS Code `>=1.90.0`。

## 当前功能状态

| 功能                            | 状态                     |
| ------------------------------- | ------------------------ |
| 独立的 MC/MK 语言注册           | 已提供                   |
| 基础 MC/MK 词法高亮             | 已提供初始版本           |
| 真实 TextMate tokenization 测试 | 已提供                   |
| MC/MK 语言配置                  | 已提供                   |
| MC/MK 代码片段                  | 已提供                   |
| 完整 TextMate 语法              | 未实现                   |
| 语义高亮、诊断、补全            | 未实现                   |
| LSP 集成                        | 未实现，仅保留架构扩展点 |
| MC 配置求值、MK 执行和构建命令  | 未实现                   |

当前语法资源覆盖注释、字符串、数字、关键字、directive、配置引用、内建函数、动作、运算符和标点等可明确识别的词法结构。测试直接使用 `vscode-textmate` 与 `vscode-oniguruma` 加载扩展实际注册的 grammar，并检查具体 token scope。它们不进行语义校验，也不保证与 CCMake 编译器诊断一致。权威语法摘要见 [docs/LANGUAGE_SPEC.md](docs/LANGUAGE_SPEC.md)。

## 开发环境

建议使用：

- Node.js `^22.13.0` 或 `>=24.0.0`（CI 使用 Node.js 22）
- npm `>=10`
- VS Code `>=1.90.0`

安装依赖并验证项目：

```bash
npm install
npm run compile
npm run lint
npm test
npm run package
```

仓库提交 `package-lock.json` 后，CI 和可复现安装应优先使用 `npm ci`。

常用脚本：

| 命令                  | 用途                                  |
| --------------------- | ------------------------------------- |
| `npm run compile`     | 将 TypeScript 编译到 `out/`           |
| `npm run watch`       | 监听 TypeScript 变化                  |
| `npm run check-types` | 只做类型检查                          |
| `npm run lint`        | ESLint 与 Prettier 检查               |
| `npm run format`      | 使用 Prettier 格式化                  |
| `npm run manual-test` | 自动检查、打包并启动语法手动测试      |
| `npm test`            | 运行真实 tokenization、资源与清单测试 |
| `npm run package`     | 按版本生成并验证 VSIX                 |

更完整的工作流见 [docs/DEVELOPMENT.md](docs/DEVELOPMENT.md)。

## 一键手动测试

在仓库根目录运行：

```bash
npm run manual-test
```

脚本会干净安装依赖，依次执行类型检查、lint、测试和 VSIX 打包，然后启动 Extension Development Host 并自动打开 MC/MK 示例文件。之后只需按 [手动测试指导](docs/MANUAL_TESTING.md) 检查语言模式、语法高亮、代码片段、注释切换和括号行为。

依赖已安装时可使用 `npm run manual-test -- --skip-install`；只执行自动检查而不启动 VS Code 时使用 `npm run manual-test -- --no-launch`。

## 本地调试

1. 在仓库根目录运行 `npm install`。
2. 在 VS Code 中打开本仓库。
3. 按 `F5`，选择 `Run CCMake Extension`。
4. 在打开的 Extension Development Host 中打开 `test/fixtures/mc/grammar.mc` 或 `test/fixtures/mk/grammar.mk`。
5. 使用命令面板的 `Developer: Inspect Editor Tokens and Scopes` 检查作用域。

调试配置会先执行 `npm: compile`，并使用 `--disable-extensions` 隔离其他扩展。

## 打包 VSIX

```bash
npm run package
```

生成的文件名为 `ccmake-language-support-<version>.vsix`，其中 `<version>` 直接来自 `package.json`。脚本会在打包后读取 ZIP 清单，检查两份 grammar、两份语言配置、两份片段、扩展入口和许可证是否存在，并拒绝包含源码、测试、开发脚本、文档或 source map 的归档。

```bash
npm run package
npx vsce ls
```

生成的文件可通过 VS Code 的“从 VSIX 安装...”加载。`.vscodeignore` 会排除源码、测试、开发文档、lock 文件、source map 和 `node_modules`，只保留运行时需要的扩展内容。

本阶段不会发布到 Marketplace，也不会创建 GitHub Release。

## CI 手动运行

仓库的 `CI` 工作流除 push 到 `main` 和 pull request 外，也支持在 GitHub 的 Actions 页面选择 `CI`，点击 `Run workflow` 手动执行。工作流会完成依赖安装、类型检查、lint、真实 tokenization 测试、VSIX 打包与内容验证，并将生成的 VSIX 上传为 artifact。

## `.mk` 语言关联冲突

Makefile 相关扩展通常也声明 `.mk`。VS Code 最终选择哪个语言取决于扩展的显式关联和安装状态，因此把 `.mk` 解读为 CCMake MK 不能被所有工作区可靠地自动推断。

插件不会写入覆盖性的全局语言关联。需要在 CCMake 项目中强制识别 `.mk` 时，可在项目 `.vscode/settings.json` 中加入：

```json
{
  "files.associations": {
    "*.mk": "ccmake-mk"
  }
}
```

如果只想识别某个文件，也可以使用：

```json
{
  "files.associations": {
    "build.mk": "ccmake-mk"
  }
}
```

把该设置放在 User Settings 会影响所有工作区；推荐放在 CCMake 项目的 Workspace Settings。MC 的 `.mc` 也可能与其他扩展冲突，应使用同样的按工作区覆盖方式处理。

## 文档

- [语言规范摘要](docs/LANGUAGE_SPEC.md)
- [项目架构](docs/ARCHITECTURE.md)
- [开发指南](docs/DEVELOPMENT.md)
- [手动测试指导](docs/MANUAL_TESTING.md)
- [发布检查清单](docs/RELEASE.md)
- [更新记录](CHANGELOG.md)

## 许可证

本仓库使用 GPL-3.0-only，详见 [LICENSE](LICENSE)。
