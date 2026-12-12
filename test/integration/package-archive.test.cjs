const assert = require("node:assert/strict");
const { Buffer } = require("node:buffer");
const { createWriteStream } = require("node:fs");
const { mkdtemp, rename, rm } = require("node:fs/promises");
const { tmpdir } = require("node:os");
const path = require("node:path");
const { pipeline } = require("node:stream/promises");
const test = require("node:test");
const yazl = require("yazl");

async function createArchive(t, entries) {
  const directory = await mkdtemp(path.join(tmpdir(), "ccmake-vsix-test-"));
  const archivePath = path.join(directory, "fixture.vsix");
  t.after(async () => {
    await rm(directory, { recursive: true, force: true });
  });

  const zip = new yazl.ZipFile();
  for (const [entryName, content] of Object.entries(entries)) {
    zip.addBuffer(Buffer.from(content), entryName);
  }
  zip.end();
  await pipeline(zip.outputStream, createWriteStream(archivePath));
  return archivePath;
}

async function loadPackageVerifier() {
  return import("../../scripts/package-extension.mjs");
}

test("readArchiveEntry returns present entries and releases the ZIP handle", async (t) => {
  const archivePath = await createArchive(t, {
    "extension/package.json": '{"name":"fixture"}',
  });
  const { readArchiveEntry } = await loadPackageVerifier();

  const content = await readArchiveEntry("extension/package.json", archivePath);
  assert.deepEqual(JSON.parse(content.toString("utf8")), { name: "fixture" });

  const renamedPath = `${archivePath}.renamed`;
  await rename(archivePath, renamedPath);
  assert.equal(path.basename(renamedPath), "fixture.vsix.renamed");
});

test(
  "readArchiveEntry rejects explicitly when the requested entry is absent",
  { timeout: 2_000 },
  async (t) => {
    const archivePath = await createArchive(t, {
      "[Content_Types].xml": "<Types />",
      "extension/readme.md": "# Fixture",
    });
    const { listArchiveEntries, readArchiveEntry } = await loadPackageVerifier();

    assert.deepEqual(await listArchiveEntries(archivePath), [
      "[Content_Types].xml",
      "extension/readme.md",
    ]);
    await assert.rejects(
      readArchiveEntry("extension/package.json", archivePath),
      /VSIX 缺少归档条目: extension\/package\.json/,
    );

    const renamedPath = `${archivePath}.renamed`;
    await rename(archivePath, renamedPath);
    assert.equal(path.basename(renamedPath), "fixture.vsix.renamed");
  },
);

test("verifyArchive reports a missing extension manifest without hanging", async (t) => {
  const archivePath = await createArchive(t, {
    "[Content_Types].xml": "<Types />",
    "extension.vsixmanifest": "<PackageManifest />",
    "extension/readme.md": "# Fixture",
  });
  const { verifyArchive } = await loadPackageVerifier();

  await assert.rejects(verifyArchive(archivePath), /VSIX 缺少归档条目: extension\/package\.json/);
});
