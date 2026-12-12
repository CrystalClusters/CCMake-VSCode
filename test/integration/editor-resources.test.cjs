const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const test = require("node:test");

const repositoryRoot = path.resolve(__dirname, "../..");

function readJson(relativePath) {
  return JSON.parse(fs.readFileSync(path.join(repositoryRoot, relativePath), "utf8"));
}

function materializeSnippet(snippet) {
  return snippet.body
    .join("\n")
    .replace(/\$\{\d+:([^}]*)\}/g, "$1")
    .replace(/\$\d+/g, "")
    .replaceAll("\\$", "$")
    .replaceAll("\\}", "}");
}

test("MC and MK language configurations expose compatible editor behavior", () => {
  const mc = readJson("language-configuration/mc-language-configuration.json");
  const mk = readJson("language-configuration/mk-language-configuration.json");

  for (const configuration of [mc, mk]) {
    assert.equal(configuration.comments.lineComment, "//");
    assert.deepEqual(configuration.comments.blockComment, ["/*", "*/"]);
    assert.ok(configuration.autoClosingPairs.some((pair) => pair.open === '"'));
    assert.ok(configuration.surroundingPairs.some((pair) => pair.open === '"'));
    assert.doesNotThrow(() => new RegExp(configuration.wordPattern));
    assert.doesNotThrow(() => new RegExp(configuration.indentationRules.increaseIndentPattern));
    assert.doesNotThrow(() => new RegExp(configuration.indentationRules.decreaseIndentPattern));
  }

  assert.deepEqual(mc.brackets, [
    ["{", "}"],
    ["[", "]"],
  ]);
  assert.deepEqual(mk.brackets, [
    ["(", ")"],
    ["{", "}"],
    ["[", "]"],
  ]);
  assert.match("project_name", new RegExp(`^(?:${mc.wordPattern})$`));
  assert.match("2.5E-2", new RegExp(`^(?:${mc.wordPattern})$`));
  assert.match("project_name", new RegExp(`^(?:${mk.wordPattern})$`));
  assert.doesNotMatch("2project", new RegExp(`^(?:${mk.wordPattern})$`));
});

test("important MC snippets materialize to documented syntax", () => {
  const snippets = readJson("snippets/mc.json");
  const rendered = Object.fromEntries(
    Object.entries(snippets).map(([name, snippet]) => [name, materializeSnippet(snippet)]),
  );

  assert.equal(rendered["MC include"], '@include "path/to/config.mc";\n');
  assert.equal(rendered["MC object field"], '"section": {\n\t"key": "value";\n};\n');
  assert.equal(rendered["MC array field"], '"values": ["first"];\n');
  assert.equal(rendered["MC reference"], "${ref path.to.value}");
  assert.equal(rendered["MC find"], '${find ./src -include "*.c" -exclude "*_test.c"}');
});

test("important MK snippets materialize to documented syntax", () => {
  const snippets = readJson("snippets/mk.json");
  const rendered = Object.fromEntries(
    Object.entries(snippets).map(([name, snippet]) => [name, materializeSnippet(snippet)]),
  );

  assert.equal(rendered["MK include config"], '@include "path/to/project.mc";\n');
  assert.equal(
    rendered["MK import function"],
    '@import func function_name from "path/to/module.mk";\n',
  );
  assert.equal(rendered["MK main"], "func main() -> void {\n\t\n}");
  assert.equal(rendered["MK typed variable"], 'string name = "value";\n');
  assert.equal(rendered["MK list variable"], 'list<string> values = {"first"};\n');
  assert.equal(rendered["MK if"], "if (condition) {\n\t\n}");
  assert.equal(rendered["MK for in"], "for (string item in items) {\n\t\n}");
  assert.equal(rendered["MK command action"], 'command(program, {"-arg"});\n');
});

test("snippet bodies do not leave unresolved tab stops after materialization", () => {
  for (const relativePath of ["snippets/mc.json", "snippets/mk.json"]) {
    for (const snippet of Object.values(readJson(relativePath))) {
      const text = materializeSnippet(snippet);
      assert.doesNotMatch(text, /\$\{\d+(?::|})/);
      assert.ok(text.length > 0);
    }
  }
});
