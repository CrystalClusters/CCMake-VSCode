# Changelog

All notable changes to CCMake MC/MK Language Tools are documented in this file.

## [1.0.0] - 2026-12-12

### Added

- One-command `npm run manual-test` preflight that verifies the project, builds a VSIX, and launches the Extension Development Host.
- Dedicated manual testing guide for language mode, syntax highlighting, snippets, and editor behavior checks.
- Real `vscode-textmate` and `vscode-oniguruma` tokenization tests with explicit MC/MK scope assertions.
- Expanded MC/MK grammar, edge-case, editor-configuration, and snippet-materialization fixtures.
- VSIX archive verification for required runtime resources and excluded development files.
- `workflow_dispatch` CI trigger and version-derived VSIX filenames.
- Independent `ccmake-mc` and `ccmake-mk` language registrations.
- Language configuration files and snippets for both languages.
- TypeScript extension entry point, npm scripts, and VS Code debug tasks.
- Architecture, development, manual-testing, release, and authoritative language-specification notes.
- Marketplace icon derived from the official CrystalClusters brand mark, gallery theme, and final VSIX installation checks.

### Changed

- MK function declarations now distinguish the `func` keyword from the function name.
- MC builtin expressions support recursive nested expression scopes.
- MC `ref`/`find` snippets now preserve literal `${...}` text correctly.
- Both languages now define bracket-aware indentation rules.

### Fixed

- VSIX entry lookup now rejects explicitly when an archive entry is missing instead of waiting indefinitely.
- ZIP metadata and entry streams are closed safely on both success and failure paths.
