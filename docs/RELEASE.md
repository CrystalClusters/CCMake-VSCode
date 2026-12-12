# 发布检查清单

当前目标版本为 `1.0.0`。本仓库的自动化流程只负责验证、打包和上传 VSIX artifact，不发布 Marketplace，也不创建正式 GitHub Release。

## 仓库内已完成

- `package.json` 使用 publisher `CrystalClusters`、版本 `1.0.0`、GPL-3.0-only 许可证和仓库元数据。
- Marketplace 使用 `assets/icon.png`，尺寸为 128×128。
- 图标源文件 `assets/icon.svg` 使用 CrystalClusters 官方 `logo.svg` 的标志几何；品牌来源和许可记录在 `assets/BRAND_LICENSE.txt`。
- 修改 `assets/icon.svg` 后运行 `npm run icon`，由跨平台 `@resvg/resvg-js` 重新生成 128×128 `assets/icon.png`；`npm run package` 也会自动执行该步骤。
- `README.md` 说明支持语言、当前能力、安装、`.mk` 冲突和限制。
- `CHANGELOG.md` 包含 `1.0.0` 发布说明。
- `.vscodeignore` 排除源码、测试、开发脚本、文档和 source map。
- `npm run package` 生成并验证 VSIX；缺少运行资源或误带开发文件会失败。

## 合并前人工确认

1. 检查 PR #1 的自动 CI 全部通过。
2. 在普通 VS Code 中安装 VSIX，确认 `.mc`/`.mk` 语言模式、语法、snippets、注释和括号行为。
3. 卸载并重新安装 VSIX，确认扩展可完整移除和恢复。
4. 确认 `CrystalClusters` 是可发布到 Visual Studio Marketplace 的 publisher。
5. 确认 PR 没有引入 LSP、构建执行、语义诊断或自动发布。

## 1.0.0 验收记录

在 VS Code `1.150.0` 的隔离 user-data/extensions 目录中完成：

- VSIX CLI 安装成功，扩展 ID 为 `crystalclusters.ccmake-language-support@1.0.0`；
- 普通窗口（非 Extension Development Host）中 `.mc` 显示 `CCMake MC`，`.mk` 显示 `CCMake MK`；
- MC/MK grammar 高亮实际加载；
- MK `mk-main` snippet 可从“Insert Snippet”列表找到并展开；
- 行注释切换和 `{`/`"` 自动闭合正常；
- 卸载后扩展列表为空，重新安装成功，再次卸载后测试环境恢复为空。

## 正式发布需要人工执行

以下步骤拥有外部发布副作用，必须由有 publisher 权限的维护者手动执行：

1. 合并 PR 到 `main`。
2. 在干净检出的 `main` 上运行 `npm ci`、全部质量命令和 `npm run package`。
3. 准备 Marketplace Personal Access Token，并使用 `npx vsce login CrystalClusters` 登录。
4. 使用 `npx vsce publish --packagePath ccmake-language-support-1.0.0.vsix` 发布 Marketplace 包。
5. 在 Marketplace 页面确认图标、README、CHANGELOG、许可证和版本 `1.0.0`。
6. 人工创建 GitHub Release，并附上同一 VSIX 和 SHA-256。
7. 如果 Marketplace 或 GitHub Release 需要撤销，按组织发布流程处理；本项目没有自动回滚。

不要在仓库、PR、CI 日志或聊天中提交 Marketplace token、GitHub token 或其他发布凭据。
