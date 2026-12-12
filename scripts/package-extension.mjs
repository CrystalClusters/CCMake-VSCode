#!/usr/bin/env node

import { spawnSync } from "node:child_process";
import { Buffer } from "node:buffer";
import { readFileSync, statSync } from "node:fs";
import { dirname, join, normalize, resolve } from "node:path";
import process from "node:process";
import { fileURLToPath } from "node:url";
import yauzl from "yauzl";

const repositoryRoot = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const packageJson = JSON.parse(readFileSync(join(repositoryRoot, "package.json"), "utf8"));
const vsixName = `ccmake-language-support-${packageJson.version}.vsix`;
const vsixPath = join(repositoryRoot, vsixName);

function write(message) {
  process.stdout.write(`${message}\n`);
}

function normalizeExtensionPath(value) {
  return `extension/${normalize(value).replaceAll("\\", "/").replace(/^\.\//, "")}`;
}

function runVsce() {
  const vscePackagePath = join(repositoryRoot, "node_modules", "@vscode", "vsce", "package.json");
  const vscePackage = JSON.parse(readFileSync(vscePackagePath, "utf8"));
  const vsceCli = resolve(dirname(vscePackagePath), vscePackage.bin.vsce);
  const result = spawnSync(process.execPath, [vsceCli, "package", "--out", vsixPath], {
    cwd: repositoryRoot,
    env: process.env,
    stdio: "inherit",
  });

  if (result.error) {
    throw new Error(`VSIX 打包无法启动: ${result.error.message}`);
  }
  if (result.status !== 0) {
    throw new Error(`VSIX 打包失败，退出码: ${result.status ?? "unknown"}`);
  }
}

function openZip(archivePath) {
  return new Promise((resolvePromise, rejectPromise) => {
    yauzl.open(archivePath, { lazyEntries: true }, (error, zipFile) => {
      if (error) {
        rejectPromise(error);
        return;
      }
      resolvePromise(zipFile);
    });
  });
}

function closeZip(zipFile) {
  if (zipFile.isOpen) {
    zipFile.close();
  }
}

export async function listArchiveEntries(archivePath = vsixPath) {
  const zipFile = await openZip(archivePath);
  try {
    const entries = [];
    for await (const entry of zipFile.eachEntry()) {
      entries.push(entry.fileName);
    }
    return entries;
  } finally {
    closeZip(zipFile);
  }
}

function readEntryStream(zipFile, entry) {
  return new Promise((resolvePromise, rejectPromise) => {
    zipFile.openReadStream(entry, (error, stream) => {
      if (error) {
        rejectPromise(error);
        return;
      }

      const chunks = [];
      stream.on("data", (chunk) => chunks.push(chunk));
      stream.once("end", () => resolvePromise(Buffer.concat(chunks)));
      stream.once("error", rejectPromise);
    });
  });
}

export async function readArchiveEntry(entryName, archivePath = vsixPath) {
  const zipFile = await openZip(archivePath);
  try {
    for await (const entry of zipFile.eachEntry()) {
      if (entry.fileName === entryName) {
        return await readEntryStream(zipFile, entry);
      }
    }
  } finally {
    closeZip(zipFile);
  }

  throw new Error(`VSIX 缺少归档条目: ${entryName}`);
}

export async function verifyArchive(archivePath = vsixPath) {
  if (statSync(archivePath).size === 0) {
    throw new Error("VSIX 文件为空");
  }

  const entries = new Set(await listArchiveEntries(archivePath));
  const packagedManifest = JSON.parse(
    (await readArchiveEntry("extension/package.json", archivePath)).toString("utf8"),
  );

  const requiredEntries = new Set([
    "[Content_Types].xml",
    "extension.vsixmanifest",
    "extension/package.json",
    normalizeExtensionPath(packagedManifest.main),
    "extension/readme.md",
    "extension/changelog.md",
    "extension/LICENSE.txt",
  ]);

  for (const language of packagedManifest.contributes.languages) {
    requiredEntries.add(normalizeExtensionPath(language.configuration));
  }
  for (const grammar of packagedManifest.contributes.grammars) {
    requiredEntries.add(normalizeExtensionPath(grammar.path));
  }
  for (const snippet of packagedManifest.contributes.snippets) {
    requiredEntries.add(normalizeExtensionPath(snippet.path));
  }

  for (const requiredEntry of requiredEntries) {
    if (!entries.has(requiredEntry)) {
      throw new Error(`VSIX 缺少运行资源: ${requiredEntry}`);
    }
  }

  const forbiddenPrefixes = [
    "extension/.github/",
    "extension/.vscode/",
    "extension/docs/",
    "extension/node_modules/",
    "extension/scripts/",
    "extension/src/",
    "extension/test/",
  ];
  const forbiddenEntries = [...entries].filter(
    (entry) =>
      forbiddenPrefixes.some((prefix) => entry.startsWith(prefix)) ||
      entry.endsWith(".map") ||
      entry.endsWith("package-lock.json") ||
      entry.endsWith(".gitignore"),
  );

  if (forbiddenEntries.length > 0) {
    throw new Error(`VSIX 包含开发文件: ${forbiddenEntries.join(", ")}`);
  }

  write(`VSIX 内容验证通过: ${entries.size} 个归档条目`);
}

const isMain = process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url);

if (isMain) {
  try {
    runVsce();
    await verifyArchive();
    write(`VSIX: ${vsixPath}`);
  } catch (error) {
    process.stderr.write(`[package] ${error instanceof Error ? error.message : String(error)}\n`);
    process.exitCode = 1;
  }
}
