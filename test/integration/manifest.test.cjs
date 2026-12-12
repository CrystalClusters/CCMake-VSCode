const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const test = require("node:test");

const repositoryRoot = path.resolve(__dirname, "../..");
const packageJson = JSON.parse(fs.readFileSync(path.join(repositoryRoot, "package.json"), "utf8"));

function assertRepositoryFile(relativePath) {
  const absolutePath = path.join(repositoryRoot, relativePath);
  assert.ok(fs.existsSync(absolutePath), `missing manifestation resource: ${relativePath}`);
  assert.ok(fs.statSync(absolutePath).size > 0, `empty manifestation resource: ${relativePath}`);
  return absolutePath;
}

test("manifest exposes the expected identity and supported VS Code range", () => {
  assert.equal(packageJson.name, "ccmake-language-support");
  assert.equal(packageJson.displayName, "CCMake MC/MK Language Tools");
  assert.equal(packageJson.publisher, "CrystalClusters");
  assert.equal(packageJson.version, "1.0.0");
  assert.equal(packageJson.engines.vscode, "^1.90.0");
  assert.equal(packageJson.license, "GPL-3.0-only");
  assert.equal(packageJson.icon, "./assets/icon.png");
  assert.deepEqual(packageJson.galleryBanner, {
    color: "#0A2233",
    theme: "dark",
  });

  const icon = fs.readFileSync(assertRepositoryFile("assets/icon.png"));
  assert.deepEqual([...icon.subarray(0, 8)], [0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]);
  assert.equal(icon.readUInt32BE(16), 128);
  assert.equal(icon.readUInt32BE(20), 128);
  assertRepositoryFile("assets/icon.svg");
  assertRepositoryFile("assets/brand-logo.svg");
  const brandLicense = fs.readFileSync(assertRepositoryFile("assets/BRAND_LICENSE.txt"), "utf8");
  assert.match(brandLicense, /CrystalClusters logo and brand assets/);
  assert.match(brandLicense, /349e34ee31f5c868ce34bd6d360b0404a4a4ce7e/);
});

test("MC and MK have independent language, grammar, configuration, and snippet entries", () => {
  const expected = [
    {
      id: "ccmake-mc",
      extension: ".mc",
      scopeName: "source.ccmake.mc",
      configuration: "./language-configuration/mc-language-configuration.json",
      grammar: "./syntaxes/mc.tmLanguage.json",
      snippets: "./snippets/mc.json",
    },
    {
      id: "ccmake-mk",
      extension: ".mk",
      scopeName: "source.ccmake.mk",
      configuration: "./language-configuration/mk-language-configuration.json",
      grammar: "./syntaxes/mk.tmLanguage.json",
      snippets: "./snippets/mk.json",
    },
  ];

  for (const language of expected) {
    const languageContribution = packageJson.contributes.languages.find(
      (entry) => entry.id === language.id,
    );
    const grammarContribution = packageJson.contributes.grammars.find(
      (entry) => entry.language === language.id,
    );
    const snippetContribution = packageJson.contributes.snippets.find(
      (entry) => entry.language === language.id,
    );

    assert.ok(languageContribution, `missing language ${language.id}`);
    assert.deepEqual(languageContribution.extensions, [language.extension]);
    assert.equal(languageContribution.configuration, language.configuration);
    assert.equal(grammarContribution.scopeName, language.scopeName);
    assert.equal(grammarContribution.path, language.grammar);
    assert.equal(snippetContribution.path, language.snippets);

    for (const relativePath of [language.configuration, language.grammar, language.snippets]) {
      JSON.parse(fs.readFileSync(assertRepositoryFile(relativePath), "utf8"));
    }
  }

  const languageIds = packageJson.contributes.languages.map((entry) => entry.id);
  const scopeNames = packageJson.contributes.grammars.map((entry) => entry.scopeName);
  assert.deepEqual(languageIds, ["ccmake-mc", "ccmake-mk"]);
  assert.equal(new Set(scopeNames).size, 2);
});

test("manifest does not impose a global .mk association or add a runtime server", () => {
  assert.deepEqual(packageJson.activationEvents, ["onLanguage:ccmake-mc", "onLanguage:ccmake-mk"]);
  assert.equal(packageJson.contributes.configuration, undefined);
  assert.equal(packageJson.contributes.commands, undefined);
  assert.equal(fs.existsSync(path.join(repositoryRoot, "src", "lsp")), false);
});

test("compiled extension entry point exists after the pretest compile", () => {
  const mainFile = assertRepositoryFile(packageJson.main.replace(/^\.\//, ""));
  assert.match(path.basename(mainFile), /^extension\.js$/);
});

test("CI runs type checks, linting, tests, and VSIX packaging", () => {
  const workflow = fs.readFileSync(assertRepositoryFile(".github/workflows/ci.yml"), "utf8");

  assert.match(workflow, /npm ci/);
  assert.match(workflow, /npm run check-types/);
  assert.match(workflow, /npm run lint/);
  assert.match(workflow, /npm test/);
  assert.match(workflow, /npm run package/);
  assert.match(workflow, /workflow_dispatch:/);
  assert.match(workflow, /path: ccmake-language-support-\*\.vsix/);
  assert.doesNotMatch(workflow, /vsce publish/);
});

test("manual test entry runs the pre-push script without being packaged", () => {
  assert.equal(packageJson.scripts["manual-test"], "node scripts/manual-test.mjs");
  assertRepositoryFile("scripts/manual-test.mjs");

  const ignoreFile = fs.readFileSync(assertRepositoryFile(".vscodeignore"), "utf8");
  assert.match(ignoreFile, /^scripts\/\*\*$/m);
});

test("VSIX filename is derived from package version in one place", () => {
  assert.equal(
    packageJson.scripts.package,
    "npm run compile && npm run icon && node scripts/package-extension.mjs",
  );
  assert.equal(packageJson.scripts.icon, "node scripts/generate-icon.mjs");

  const packageScript = fs.readFileSync(
    assertRepositoryFile("scripts/package-extension.mjs"),
    "utf8",
  );
  const manualScript = fs.readFileSync(assertRepositoryFile("scripts/manual-test.mjs"), "utf8");
  const workflow = fs.readFileSync(assertRepositoryFile(".github/workflows/ci.yml"), "utf8");

  for (const source of [packageScript, manualScript, workflow]) {
    assert.doesNotMatch(source, /ccmake-language-support-\d+\.\d+\.\d+\.vsix/);
  }
  assert.match(packageScript, /ccmake-language-support-\$\{packageJson\.version\}\.vsix/);
  assert.match(manualScript, /ccmake-language-support-\$\{packageJson\.version\}\.vsix/);
  assertRepositoryFile("scripts/package-extension.mjs");
});
