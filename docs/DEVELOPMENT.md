# 开发指南

## 必需工具

- Node.js `^22.13.0` 或 `>=24.0.0`
- npm `>=10`
- VS Code `>=1.90.0`
- Git

项目当前不要求本机安装 CCMake。扩展只提供语言元数据，不执行 MC/MK。

## 安装依赖

首次安装：

```bash
npm install
```

提交 lock 文件后，推荐使用可复现安装：

```bash
npm ci
```

开发依赖包括 TypeScript、ESLint、Prettier、VS Code 类型声明、`@vscode/vsce`、`vscode-textmate`、`vscode-oniguruma` 和 `yauzl`。项目没有运行时 npm 依赖。

## 日常开发

1. 修改 `syntaxes/`、`language-configuration/` 或 `snippets/`。
2. 如果修改 TypeScript 入口，运行 `npm run watch`。
3. 运行 `npm run check-types`。
4. 运行 `npm run lint`。
5. 运行 `npm test`，确认真实 token scope 没有回归。

常用命令：

```bash
npm run compile
npm run watch
npm run check-types
npm run lint
npm run format
npm run manual-test
npm test
npm run package
```

`npm run lint` 同时执行 ESLint 和 Prettier 检查；`npm run format` 会写回格式。

## 在 Extension Development Host 中调试

1. 使用 VS Code 打开仓库根目录。
2. 按 `F5`，选择 `Run CCMake Extension`。
3. 新的 Extension Development Host 启动后，打开：
   - `test/fixtures/mc/grammar.mc`
   - `test/fixtures/mk/grammar.mk`
4. 从命令面板运行 `Developer: Inspect Editor Tokens and Scopes`，核对语言 ID 和 TextMate 作用域。
5. 修改 TypeScript 后可停止调试并重新按 `F5`；语法和片段资源通常需要重新加载扩展开发宿主才能看到变化。

`.vscode/tasks.json` 还提供 `npm: watch`、`npm: lint`、`npm: test` 和 `npm: package` 任务。

## 一键手动测试

提交代码前推荐运行：

```bash
npm run manual-test
```

该命令完成所有可自动化检查并启动 Extension Development Host。需要人工确认的视觉语法、片段和编辑器行为见 [MANUAL_TESTING.md](MANUAL_TESTING.md)。

加快重复测试可运行：

```bash
npm run manual-test -- --skip-install
```

仅执行自动化门禁、不启动 VS Code：

```bash
npm run manual-test -- --no-launch
```

## 测试

```bash
npm test
```

`pretest` 会先编译 TypeScript，然后使用 Node.js 内置测试运行器检查：

- MC/MK grammar 是否存在且使用独立作用域；
- `vscode-textmate` 是否能加载清单实际注册的 grammar；
- fixture 中关键字、字符串、数字、注释、directive、配置引用、内建函数、动作、运算符和标点产生的具体 scope；
- 注释和字符串不会错误暴露普通关键字或配置引用；
- MC 嵌套 builtin、MK 转义字符串和跨行块注释状态；
- 语言配置、缩进规则和重要片段的展开内容；
- VS Code 清单中的语言、grammar、配置和片段是否一一对应；
- 编译后的扩展入口是否存在；
- CI 是否包含手动触发、动态 VSIX 路径、类型检查、lint、测试和打包。
- 异常 VSIX 缺少 `extension/package.json` 时是否快速失败、给出明确错误并释放 ZIP 文件句柄。

命令行单独运行某个测试文件：

```bash
node --test test/grammar/resources.test.cjs
node --test test/grammar/textmate-mc.test.cjs test/grammar/textmate-mk.test.cjs
node --test test/integration/editor-resources.test.cjs
node --test test/integration/manifest.test.cjs
```

## VSIX 打包

```bash
npm run package
```

输出文件名由 `package.json` 版本决定：

```text
ccmake-language-support-<version>.vsix
```

打包脚本会自动读取生成后的 VSIX，验证清单声明的入口、grammar、语言配置、片段和许可证存在，并检查源码、测试、开发脚本、文档和 source map 没有进入归档。也可以额外使用：

```bash
npx vsce ls
```

`.vscodeignore` 排除以下开发内容：

- `.github/`
- `.vscode/`
- `src/`
- `test/`
- `docs/`
- `node_modules/`
- source map
- lock 文件和工具配置

VSIX 发布、Marketplace 凭据和 GitHub Release 不在当前开发流程内。

## 修改语言资源时的约束

- 不得把 MC 和 MK 合并成一个 Language ID。
- 不得让两个 grammar 共享同一个根作用域。
- 不得用 MC 的键值/对象规则替代 MK 脚本规则，或反之。
- 不得为了 `.mk` 便利而悄悄增加全局 Makefile 覆盖设置。
- 未完成规则应在 `docs/LANGUAGE_SPEC.md` 和 `CHANGELOG.md` 中保持可见。
- 新语法行为应先找到上游文档、解析器或测试依据。

## CI

`.github/workflows/ci.yml` 在 push 到 `main`、pull request 以及 GitHub Actions 页面的 `Run workflow` 手动触发时运行：

```text
npm ci
npm run check-types
npm run lint
npm test
npm run package
```

CI 只保存 VSIX artifact，不执行 Marketplace 发布，不读取发布 secrets。
