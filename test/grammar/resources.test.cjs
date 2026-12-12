const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const test = require("node:test");

const repositoryRoot = path.resolve(__dirname, "../..");

function readJson(relativePath) {
  return JSON.parse(fs.readFileSync(path.join(repositoryRoot, relativePath), "utf8"));
}

function collectScopeNames(value, output = []) {
  if (Array.isArray(value)) {
    for (const item of value) {
      collectScopeNames(item, output);
    }
  } else if (value && typeof value === "object") {
    if (typeof value.name === "string" && value.name.includes("ccmake")) {
      output.push(value.name);
    }
    for (const child of Object.values(value)) {
      collectScopeNames(child, output);
    }
  }
  return output;
}

function assertGrammarRegexesCompile(value, location = "root") {
  if (Array.isArray(value)) {
    value.forEach((item, index) => assertGrammarRegexesCompile(item, `${location}[${index}]`));
    return;
  }
  if (!value || typeof value !== "object") {
    return;
  }

  for (const key of ["match", "begin", "end", "while"]) {
    if (typeof value[key] === "string") {
      assert.doesNotThrow(
        () => new RegExp(value[key]),
        `${location}.${key} must be a valid regular expression`,
      );
    }
  }

  for (const [key, child] of Object.entries(value)) {
    assertGrammarRegexesCompile(child, `${location}.${key}`);
  }
}

test("MC and MK grammars use independent roots and language-scoped names", () => {
  const mc = readJson("syntaxes/mc.tmLanguage.json");
  const mk = readJson("syntaxes/mk.tmLanguage.json");

  assert.equal(mc.scopeName, "source.ccmake.mc");
  assert.equal(mk.scopeName, "source.ccmake.mk");
  assert.ok(mc.patterns.length > 0);
  assert.ok(mk.patterns.length > 0);

  for (const scope of collectScopeNames(mc)) {
    assert.match(scope, /\.ccmake\.mc$/);
  }
  for (const scope of collectScopeNames(mk)) {
    assert.match(scope, /\.ccmake\.mk$/);
  }
});

test("all initial TextMate expressions compile", () => {
  for (const relativePath of ["syntaxes/mc.tmLanguage.json", "syntaxes/mk.tmLanguage.json"]) {
    assertGrammarRegexesCompile(readJson(relativePath), relativePath);
  }
});

test("initial grammars cover comments, strings, and numeric literals", () => {
  const mc = readJson("syntaxes/mc.tmLanguage.json");
  const mk = readJson("syntaxes/mk.tmLanguage.json");

  for (const [grammar, languageSuffix] of [
    [mc, "ccmake.mc"],
    [mk, "ccmake.mk"],
  ]) {
    const names = new Set(collectScopeNames(grammar));
    assert.ok(names.has(`comment.line.double-slash.${languageSuffix}`));
    assert.ok(names.has(`comment.block.${languageSuffix}`));
    assert.ok(names.has(`constant.numeric.${languageSuffix}`));
    assert.ok(
      [...names].some((name) => name.startsWith("string.quoted.double.")),
      "expected a double-quoted string scope",
    );
  }
});

test("MK grammar includes config references and the fixed main entry syntax", () => {
  const mk = readJson("syntaxes/mk.tmLanguage.json");
  const names = new Set(collectScopeNames(mk));
  const functionPattern = mk.repository["function-declarations"].patterns[0].match;

  assert.ok(names.has("variable.other.config.ccmake.mk"));
  assert.ok(names.has("entity.name.function.ccmake.mk"));
  assert.match("func main", new RegExp(functionPattern));
});

test("snippet files are non-empty and independently keyed", () => {
  const mc = readJson("snippets/mc.json");
  const mk = readJson("snippets/mk.json");

  assert.ok(Object.keys(mc).length >= 5);
  assert.ok(Object.keys(mk).length >= 8);
  assert.ok(Object.keys(mc).every((key) => key.startsWith("MC ")));
  assert.ok(Object.keys(mk).every((key) => key.startsWith("MK ")));

  for (const snippets of [mc, mk]) {
    for (const definition of Object.values(snippets)) {
      assert.ok(Array.isArray(definition.prefix));
      assert.ok(definition.prefix.length > 0);
      assert.ok(Array.isArray(definition.body));
      assert.ok(definition.body.length > 0);
    }
  }
});
