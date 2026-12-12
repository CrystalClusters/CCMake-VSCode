# 手动测试指导

本项目的自动化部分由脚本、`npm test` 和 GitHub Actions 负责。需要人工确认的只有 VS Code 编辑器中的实际呈现效果：

- 两种文件是否使用正确的 Language ID；
- TextMate 语法产生的颜色是否符合预期；
- 代码片段、自动闭合和注释切换是否正常。

人工测试依赖两件事：运行一键测试脚本，以及在 VS Code Extension Development Host 中检查两个综合示例文件。真实 TextMate token 测试、资源测试、打包内容和 CI 检查均由自动化负责。

## 一键测试

在仓库根目录运行：

```powershell
npm run manual-test
```

脚本会依次执行：

1. `npm ci` 干净安装依赖；
2. `npm run check-types`；
3. `npm run lint`；
4. `npm test`；
5. `npm run package`；
6. 确认 VSIX 已生成；
7. 启动 VS Code Extension Development Host；
8. 自动打开 `test/fixtures/mc/grammar.mc` 和 `test/fixtures/mk/grammar.mk`。

如果依赖已经安装、只想快速重复视觉检查：

```powershell
npm run manual-test -- --skip-install
```

如果只想在提交前运行自动化检查，不启动 VS Code：

```powershell
npm run manual-test -- --no-launch
```

## 手动启动 VS Code 的方法

一键脚本无法找到 `code` 命令，或需要调试 TypeScript 入口时，使用 `F5`：

1. 在 VS Code 中打开 `D:\works\github\CCMake-VSCode`。
2. 第一次使用时运行 `npm ci`。
3. 按 `F5`。
4. 在调试配置列表中选择 `Run CCMake Extension`。
5. 等待新的 Extension Development Host 窗口打开。
6. 在新窗口打开两个 fixture：
   - `test/fixtures/mc/grammar.mc`
   - `test/fixtures/mk/grammar.mk`

调试配置会执行 `npm: compile`，加载当前源码，并用 `--disable-extensions` 排除其他已安装扩展的干扰。

语法或片段文件修改后，需要停止调试并重新按 `F5`，或在新窗口中运行 `Developer: Reload Window`。

## MC 人工检查

打开 `test/fixtures/mc/grammar.mc` 后检查：

1. 右下角语言模式显示 `CCMake MC`。
2. `//` 注释具有注释颜色。
3. `@include`、配置键、字符串、数字、`true`/`false` 和 `${...}` 有可见的高亮差异。
4. `{ ... }`、`[ ... ]` 中按换行时，缩进和括号行为正常。
5. `Ctrl+/` 可以切换行注释。
6. 输入片段前缀并触发建议：

```text
mc-include
mc-object
mc-array
mc-ref
mc-find
```

MC 当前只提供基础词法高亮，不应期待语义诊断、字段补全或引用跳转。

## MK 人工检查

打开 `test/fixtures/mk/grammar.mk` 后检查：

1. 右下角语言模式显示 `CCMake MK`。
2. 注释、`func`、`void`、`list`、`string`、`if`、`return` 等关键字有区分。
3. 字符串、数字、`@{...}` 配置引用和函数名有可见高亮。
4. `( ... )`、`{ ... }`、`[ ... ]` 自动闭合正常。
5. `Ctrl+/` 可以切换行注释。
6. 输入片段前缀并触发建议：

```text
mk-include
mk-import
mk-main
mk-var
mk-list
mk-if
mk-for
mk-command
```

MK 当前不会执行命令，也不会进行类型检查、诊断或补全。

## 检查实际 TextMate 作用域

将光标放在待检查的 token 上，打开命令面板并运行：

```text
Developer: Inspect Editor Tokens and Scopes
```

重点确认：

- MC 根作用域是 `source.ccmake.mc`；
- MK 根作用域是 `source.ccmake.mk`；
- 注释、字符串和数字分别落在对应语言命名空间中；
- 两个语言没有使用对方的作用域。

## `.mk` 语言模式冲突

一键脚本和 `F5` 都会在新窗口中禁用其他扩展，因此正常情况下 `.mk` 应显示为 `CCMake MK`。

如果普通 VS Code 窗口仍把 `.mk` 识别成 Makefile：

1. 点击右下角语言模式；
2. 选择 `CCMake MK`；
3. 或按 README 中的示例设置工作区 `files.associations`。

## 人工验收标准

满足以下条件即可认为本轮视觉测试通过：

- 两个 fixture 都显示正确语言模式；
- 主要词法元素有合理且可区分的高亮；
- MC/MK 片段能够被找到并展开；
- 注释切换和括号自动闭合可用；
- 编辑器中不会把 `.mk` 错当成 Makefile。

颜色最终由用户主题决定，因此不要比较具体 RGB 值，只需确认 token 分类在主题中可区分。若语法没有刷新，停止并重新启动 Extension Development Host。
