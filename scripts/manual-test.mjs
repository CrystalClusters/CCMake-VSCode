#!/usr/bin/env node

import { spawnSync } from "node:child_process";
import { existsSync, readFileSync, statSync } from "node:fs";
import { dirname, join, resolve } from "node:path";
import process from "node:process";
import { fileURLToPath } from "node:url";

const repositoryRoot = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const packageJson = JSON.parse(readFileSync(join(repositoryRoot, "package.json"), "utf8"));
const vsixPath = join(repositoryRoot, `ccmake-language-support-${packageJson.version}.vsix`);
const fixtures = [
  join(repositoryRoot, "test", "fixtures", "mc", "grammar.mc"),
  join(repositoryRoot, "test", "fixtures", "mk", "grammar.mk"),
];

const args = process.argv.slice(2);
const knownArgs = new Set(["--skip-install", "--no-launch", "--help"]);
const unknownArgs = args.filter((arg) => !knownArgs.has(arg));

function write(message = "") {
  process.stdout.write(`${message}\n`);
}

function writeError(message) {
  process.stderr.write(`${message}\n`);
}

function printHelp() {
  write(`
CCMake MC/MK Language Tools 手动测试入口

用法:
  npm run manual-test
  npm run manual-test -- --skip-install
  npm run manual-test -- --no-launch
  npm run manual-test -- --skip-install --no-launch

选项:
  --skip-install  复用当前 node_modules，跳过 npm ci
  --no-launch     只执行自动检查并生成 VSIX，不启动 VS Code
  --help          显示此帮助
`);
}

function run(label, command, commandArgs) {
  write(`\n[manual-test] ${label}`);
  const result = spawnSync(command, commandArgs, {
    cwd: repositoryRoot,
    env: process.env,
    stdio: "inherit",
  });

  if (result.error) {
    throw new Error(`${label} 无法启动: ${result.error.message}`);
  }
  if (result.status !== 0) {
    throw new Error(`${label} 失败，退出码: ${result.status ?? "unknown"}`);
  }
}

function runNpm(label, npmArgs) {
  if (!process.env.npm_execpath) {
    throw new Error("请通过 `npm run manual-test` 启动脚本，以便定位当前 npm。");
  }
  run(label, process.execPath, [process.env.npm_execpath, ...npmArgs]);
}

function quotePowerShell(value) {
  return `'${value.replaceAll("'", "''")}'`;
}

function launchExtensionHost() {
  const vscodeArgs = [
    "--new-window",
    "--disable-extensions",
    `--extensionDevelopmentPath=${repositoryRoot}`,
    ...fixtures,
  ];

  write("\n[manual-test] 启动 VS Code Extension Development Host");

  if (process.platform === "win32") {
    const argumentList = vscodeArgs.map(quotePowerShell).join(", ");
    const command = `$vscodeArgs = @(${argumentList}); & code @vscodeArgs`;
    run("启动 VS Code", "powershell.exe", [
      "-NoProfile",
      "-ExecutionPolicy",
      "Bypass",
      "-Command",
      command,
    ]);
    return;
  }

  run("启动 VS Code", "code", vscodeArgs);
}

function main() {
  if (args.includes("--help")) {
    printHelp();
    return;
  }
  if (unknownArgs.length > 0) {
    throw new Error(`未知参数: ${unknownArgs.join(", ")}。使用 --help 查看用法。`);
  }

  const skipInstall = args.includes("--skip-install");
  const noLaunch = args.includes("--no-launch");

  write("CCMake MC/MK Language Tools 手动测试");
  write(`仓库: ${repositoryRoot}`);

  if (!skipInstall) {
    runNpm("按 package-lock.json 安装依赖", ["ci"]);
  } else if (!existsSync(join(repositoryRoot, "node_modules"))) {
    throw new Error("尚未安装依赖；去掉 --skip-install，或先运行 npm ci。");
  } else {
    write("\n[manual-test] 跳过 npm ci，复用当前 node_modules");
  }

  runNpm("检查 TypeScript 类型", ["run", "check-types"]);
  runNpm("运行 ESLint 与 Prettier", ["run", "lint"]);
  runNpm("运行自动测试", ["test"]);
  runNpm("生成 VSIX", ["run", "package"]);

  if (!existsSync(vsixPath) || statSync(vsixPath).size === 0) {
    throw new Error(`VSIX 未生成或文件为空: ${vsixPath}`);
  }

  write(`\n[manual-test] 自动检查全部通过，VSIX: ${vsixPath}`);

  if (noLaunch) {
    write("[manual-test] 已指定 --no-launch。打开仓库后按 F5 可手动启动开发宿主。");
    return;
  }

  launchExtensionHost();
  write("\n请在 Extension Development Host 中按 docs/MANUAL_TESTING.md 完成语法检查。");
}

try {
  main();
} catch (error) {
  writeError(`\n[manual-test] ${error instanceof Error ? error.message : String(error)}`);
  process.exitCode = 1;
}
