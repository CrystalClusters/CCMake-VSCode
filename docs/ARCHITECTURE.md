# 项目架构

## 目标

本扩展是 CCMake 两种语言的官方 VS Code 语言支持入口。当前阶段以声明式 VS Code Contribution 为主，已经建立真实 TextMate tokenization 回归测试，并为后续语法扩展和可选 LSP 保留边界。

## 运行时与入口

- `package.json` 是扩展清单，声明语言、语法、语言配置和片段。
- `src/extension.ts` 编译为 `out/extension.js`，是 TypeScript 扩展入口。
- `activate()` 当前不注册命令或语言服务，只保留未来功能接入点。
- `deactivate()` 当前不持有需要释放的运行时资源。
- 语言贡献本身由 VS Code 声明式加载，不依赖复杂激活逻辑。

## 语言注册

两个语言 ID 完全独立：

| 语言 | ID          | 扩展名 | 根作用域           |
| ---- | ----------- | ------ | ------------------ |
| MC   | `ccmake-mc` | `.mc`  | `source.ccmake.mc` |
| MK   | `ccmake-mk` | `.mk`  | `source.ccmake.mk` |

清单没有写入 `configurationDefaults` 或全局 `files.associations`。`.mk` 与 Makefile 扩展存在已知冲突，用户需要在工作区中显式选择 `ccmake-mk`。

## TextMate 语法

```text
syntaxes/
├── mc.tmLanguage.json
└── mk.tmLanguage.json
```

- 每个语法拥有独立根作用域和独立命名空间。
- 当前只提供基础词法规则，不是完整语言语法。
- MC 规则侧重配置键、字符串、数字、`@include` 和可嵌套的 `${...}`。
- MK 规则侧重关键字、函数声明、`@{...}`、运算符、动作和内建调用。
- 两个文件不通过 `include` 共享 repository，避免语法规则意外混合。

未来扩展 grammar 时应继续维持根作用域独立。可抽取通用 JSON 生成逻辑或测试工具，但生成的 MC/MK grammar 文件必须分开维护。

## 语言配置

```text
language-configuration/
├── mc-language-configuration.json
└── mk-language-configuration.json
```

语言配置只定义编辑器行为，例如注释符、括号、自动闭合和单词模式。它不定义语言语义，也不会改变上游 CCMake 解析规则。

## 代码片段

```text
snippets/
├── mc.json
└── mk.json
```

片段按 Language ID 独立注册。MC 片段只包含配置声明、include、`ref` 和 `find`；MK 片段只包含入口、类型、控制流、导入和动作。

## 测试架构

```text
test/
├── fixtures/
│   ├── mc/
│   │   ├── basic.mc
│   │   ├── edge.mc
│   │   └── grammar.mc
│   └── mk/
│       ├── basic.mk
│       ├── edge.mk
│       └── grammar.mk
├── grammar/
│   ├── resources.test.cjs
│   ├── textmate-test-utils.cjs
│   ├── textmate-mc.test.cjs
│   └── textmate-mk.test.cjs
└── integration/
    ├── editor-resources.test.cjs
    └── manifest.test.cjs
```

- Grammar 资源测试检查独立根作用域、命名空间、正则可编译性和必需规则。
- TextMate 测试从扩展清单解析 grammar 路径，使用 `vscode-textmate` 和 `vscode-oniguruma` 对真实 fixture 逐行 tokenize，并保留跨行规则状态。
- Token 测试断言具体 token 的根作用域、最深 scope、注释优先级、字符串转义、directive、配置引用、内建函数、动作、运算符和标点。
- Editor resource 测试验证语言配置、缩进规则以及 MC/MK 重要片段的展开结果。
- Manifest 集成测试验证清单中的语言 ID、扩展名、语法、配置、片段路径和激活事件是否一致。
- `pretest` 先运行 TypeScript 编译，测试会确认清单指向的入口文件确实存在。
- CI 再单独执行严格类型检查、ESLint、Prettier 检查和 VSIX 构建。
- `scripts/manual-test.mjs` 执行与 CI 对齐的提交前检查，并可启动 Extension Development Host 供人工检查视觉效果。

当前测试不是 VS Code Extension Host 的端到端 UI 测试。后续加入命令或 LSP 时，应增加 Extension Host 测试并保留现有静态回归检查。

## 构建与打包

- TypeScript 编译：`tsc -p tsconfig.json`，输出到 `out/`。
- 开发调试：`.vscode/launch.json` 启动 Extension Development Host。
- 扩展打包：`@vscode/vsce` 依据 `.vscodeignore` 生成 VSIX。
- `scripts/package-extension.mjs` 从 `package.json.version` 生成文件名，并使用 `yauzl` 直接读取 VSIX，验证运行资源和排除项；缺失 entry、遍历结束和错误路径都会明确 reject 并关闭归档句柄。
- CI：Node.js 22 上执行类型检查、lint、真实 token 测试和打包，支持 push、PR 与 `workflow_dispatch` 手动触发；只上传构建产物，不发布。

## 未来 LSP 集成策略

本阶段不创建 LSP server。后续建议按以下边界演进：

1. 保留 TextMate 作为立即可用的基础高亮，不让 LSP 成为打开文件的前置条件。
2. 在 `src/lsp/` 放置 Language Client；把独立 Language Server 作为单独进程构建，避免阻塞扩展宿主。
3. MC 与 MK 使用同一传输通道但不同文档语言标识和独立服务能力；语义模型仍保持分开。
4. 配置项默认关闭或显式可配置，使没有本地 `ccmake` 工具链的用户仍可使用基础语法功能。
5. 诊断必须来自确定的 parser/compiler 边界；不得把 TextMate 占位规则宣称为编译器诊断。
6. 增加协议级、Extension Host 级和 fixture 级测试，并验证进程退出、日志、安全边界和工作区信任状态。

未来若需要运行 CCMake 或读取其输出，应作为单独设计阶段处理，并明确命令执行、取消、超时、路径和工作区信任策略。
