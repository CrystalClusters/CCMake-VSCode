const assert = require("node:assert/strict");
const test = require("node:test");
const {
  expectDeepestScope,
  expectLineScope,
  expectNoScopes,
  expectScope,
  findLine,
  tokenizeSource,
} = require("./textmate-test-utils.cjs");

const MC_SCOPE = "source.ccmake.mc";

test("MC tokenization emits the intended lexical scopes", async () => {
  const result = await tokenizeSource("test/fixtures/mc/grammar.mc", MC_SCOPE);

  assert.ok(
    result.tokens
      .filter((token) => token.text.length > 0)
      .every((token) => token.scopes[0] === MC_SCOPE),
    "every non-empty MC token should retain the MC root scope",
  );
  expectDeepestScope(result, "@include", "keyword.control.import.ccmake.mc");
  expectDeepestScope(result, '"project"', "entity.name.tag.key.ccmake.mc");
  expectDeepestScope(result, '"demo"', "string.quoted.double.ccmake.mc");
  expectDeepestScope(result, "8080", "constant.numeric.ccmake.mc");
  expectDeepestScope(result, "1.5", "constant.numeric.ccmake.mc");
  expectDeepestScope(result, "2.5E-2", "constant.numeric.ccmake.mc");
  expectDeepestScope(result, "true", "constant.language.boolean.ccmake.mc");
  expectDeepestScope(result, "false", "constant.language.boolean.ccmake.mc");
  expectDeepestScope(result, "ref", "support.function.builtin.ccmake.mc");
  expectDeepestScope(result, "find", "support.function.builtin.ccmake.mc");
  expectDeepestScope(result, "-include", "keyword.operator.option.ccmake.mc");
  expectDeepestScope(result, "-exclude", "keyword.operator.option.ccmake.mc");
  expectDeepestScope(result, "toolchain.cc", "variable.other.config.ccmake.mc");
  expectDeepestScope(result, "toolchain.cflags[0]", "variable.other.config.ccmake.mc");
  expectDeepestScope(result, ":", "punctuation.separator.ccmake.mc");
  expectDeepestScope(result, "{", "punctuation.section.block.ccmake.mc");
});

test("MC comments take precedence over keywords, values, and references", async () => {
  const result = await tokenizeSource("test/fixtures/mc/grammar.mc", MC_SCOPE);
  const lineComment = findLine(result, "Line comment:");
  const blockComment = findLine(result, "Block comment:");
  const blockKeyword = findLine(result, "func main()");
  const blockReference = findLine(result, "@{not.a.config.reference}");

  expectLineScope(result, lineComment, "comment.line.double-slash.ccmake.mc");
  for (const line of [blockComment, blockKeyword, blockReference]) {
    expectLineScope(result, line, "comment.block.ccmake.mc");
    expectNoScopes(result, line, [
      "keyword.",
      "constant.",
      "support.function.",
      "variable.other.config.",
    ]);
  }
});

test("MC quoted reference-looking text remains an ordinary string", async () => {
  const result = await tokenizeSource("test/fixtures/mc/grammar.mc", MC_SCOPE);
  const quotedReference = findLine(result, "quoted_reference");

  expectScope(result, '"${ref remains.a.string}"', "string.quoted.double.ccmake.mc", {
    line: quotedReference,
  });
  expectNoScopes(result, quotedReference, ["support.function.", "variable.other.config."]);
});

test("MC nested builtin expressions preserve independent expression scopes", async () => {
  const result = await tokenizeSource("test/fixtures/mc/grammar.mc", MC_SCOPE);
  const nested = findLine(result, "nested_sources");
  const refTokens = result.tokens.filter(
    (token) => token.line === nested && token.scopes.includes("support.function.builtin.ccmake.mc"),
  );

  expectScope(result, "src", "variable.other.config.ccmake.mc", { line: nested });
  expectScope(result, "-include", "keyword.operator.option.ccmake.mc", { line: nested });
  if (!refTokens.some((token) => token.text === "ref")) {
    throw new Error("nested ${ref ...} did not retain its builtin scope");
  }
});

test("MC edge literals and empty containers use expected scopes", async () => {
  const result = await tokenizeSource("test/fixtures/mc/edge.mc", MC_SCOPE);

  expectDeepestScope(result, "-7", "constant.numeric.ccmake.mc");
  expectDeepestScope(result, "-0.5", "constant.numeric.ccmake.mc");
  expectDeepestScope(result, "1e3", "constant.numeric.ccmake.mc");
  expectDeepestScope(result, "2.5E+2", "constant.numeric.ccmake.mc");
  expectDeepestScope(result, '"valid_identifier"', "entity.name.tag.key.ccmake.mc");
  expectDeepestScope(result, '"1invalid"', "string.quoted.double.ccmake.mc");
  expectDeepestScope(result, '"C:\\temp\\file"', "string.quoted.double.ccmake.mc");
  expectDeepestScope(result, "{", "punctuation.section.block.ccmake.mc", {
    occurrence: 0,
  });
  expectDeepestScope(result, "}", "punctuation.section.block.ccmake.mc", {
    occurrence: 0,
  });
});
