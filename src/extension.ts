import type * as vscode from "vscode";

/**
 * Declarative language contributions work without activation. This entry point
 * is reserved for future commands and the optional LSP client.
 */
export function activate(_context: vscode.ExtensionContext): void {
  // Intentionally empty during the language-support scaffolding phase.
}

export function deactivate(): void {
  // No runtime resources are held in the initial release.
}
