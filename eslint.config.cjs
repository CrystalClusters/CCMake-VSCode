const js = require("@eslint/js");
const tseslint = require("typescript-eslint");

const nodeCommonJsGlobals = {
  __dirname: "readonly",
  __filename: "readonly",
  module: "readonly",
  require: "readonly",
};

module.exports = tseslint.config(
  {
    ignores: [
      ".upstream-ccmake-inspect/**",
      ".vscode-test/**",
      "node_modules/**",
      "out/**",
      "*.vsix",
    ],
  },
  js.configs.recommended,
  ...tseslint.configs.recommended,
  {
    files: ["**/*.cjs"],
    languageOptions: {
      sourceType: "commonjs",
      globals: nodeCommonJsGlobals,
    },
    rules: {
      "@typescript-eslint/no-require-imports": "off",
    },
  },
  {
    files: ["src/**/*.ts"],
    rules: {
      "@typescript-eslint/consistent-type-imports": "error",
      "@typescript-eslint/no-explicit-any": "error",
      "@typescript-eslint/no-unused-vars": [
        "error",
        {
          argsIgnorePattern: "^_",
        },
      ],
    },
  },
);
