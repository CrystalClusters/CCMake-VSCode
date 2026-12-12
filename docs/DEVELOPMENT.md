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

开发依赖包括 TypeScript、ESLint、Prettier、VS Code 类型声明和 `@vscode/vsce`。项目没有运行时 npm 依赖。

## 日常开发

1. 修改 `syntaxes/`、`language-configuration/` 或 `snippets/`。
2. 如果修改 TypeScript 入口，运行 `npm run watch`。
3. 运行 `npm run check-types`。
4. 运行 `npm run lint`。
5. 运行 `npm test`。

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
   - `test/fixtures/mc/basic.mc`
   - `test/fixtures/mk/basic.mk`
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
- 基础注释、字符串和数字规则是否存在；
- 片段文件是否非空且结构有效；
- VS Code 清单中的语言、grammar、配置和片段是否一一对应；
- 编译后的扩展入口是否存在；
- CI 是否包含类型检查、lint、测试和 VSIX 构建。

命令行单独运行某个测试文件：

```bash
node --test test/grammar/resources.test.cjs
node --test test/integration/manifest.test.cjs
```

## VSIX 打包

```bash
npm run package
```

输出文件：

```text
ccmake-language-support-0.1.0.vsix
```

如果只想检查打包内容：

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

`.github/workflows/ci.yml` 在 push 到 `main` 和 pull request 时运行：

```text
npm ci
npm run check-types
npm run lint
npm test
npm run package
```

CI 只保存 VSIX artifact，不执行 Marketplace 发布，不读取发布 secrets。
