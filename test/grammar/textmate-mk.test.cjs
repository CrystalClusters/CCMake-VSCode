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

const MK_SCOPE = "source.ccmake.mk";

test("MK tokenization emits the intended lexical scopes", async () => {
  const result = await tokenizeSource("test/fixtures/mk/grammar.mk", MK_SCOPE);
  const mainLine = findLine(result, "func main()", { fromIndex: 5, startsWith: true });

  assert.ok(
    result.tokens
      .filter((token) => token.text.length > 0)
      .every((token) => token.scopes[0] === MK_SCOPE),
    "every non-empty MK token should retain the MK root scope",
  );
  expectDeepestScope(result, "func", "keyword.control.ccmake.mk", { line: mainLine });
  expectDeepestScope(result, "main", "entity.name.function.ccmake.mk", { line: mainLine });
  expectDeepestScope(result, "@include", "keyword.control.import.ccmake.mk");
  expectDeepestScope(result, "@import", "keyword.control.import.ccmake.mk");
  expectDeepestScope(result, "string", "storage.type.primitive.ccmake.mk");
  expectDeepestScope(result, "list", "storage.type.primitive.ccmake.mk");
  expectDeepestScope(result, "void", "storage.type.primitive.ccmake.mk");
  expectDeepestScope(result, "const", "storage.modifier.ccmake.mk");
  expectScope(result, "demo", "string.quoted.double.ccmake.mk");
  expectDeepestScope(result, "2.5E-2", "constant.numeric.ccmake.mk");
  expectDeepestScope(result, "@{toolchain.cc}", "variable.other.config.ccmake.mk");
  expectDeepestScope(result, "find_files", "support.function.builtin.ccmake.mk");
  expectDeepestScope(result, "file_exists", "support.function.builtin.ccmake.mk");
  expectDeepestScope(result, "command", "support.function.builtin.action.ccmake.mk");
  expectDeepestScope(result, "mkdir", "support.function.builtin.action.ccmake.mk");
  expectDeepestScope(result, "copy", "support.function.builtin.action.ccmake.mk");
  expectDeepestScope(result, "move", "support.function.builtin.action.ccmake.mk");
  expectDeepestScope(result, "remove", "support.function.builtin.action.ccmake.mk");
  expectDeepestScope(result, "&&", "keyword.operator.ccmake.mk");
  expectDeepestScope(result, "!=", "keyword.operator.ccmake.mk");
});

test("MK comments and strings do not expose keywords or config references", async () => {
  const result = await tokenizeSource("test/fixtures/mk/grammar.mk", MK_SCOPE);
  const edgeResult = await tokenizeSource("test/fixtures/mk/edge.mk", MK_SCOPE);
  const lineComment = findLine(result, "Line comment:");
  const blockComment = findLine(result, "Block comment:");
  const blockKeyword = findLine(result, "func main() -> void { return; }");
  const blockConstant = findLine(result, 'const string hidden = "value"');

  expectLineScope(result, lineComment, "comment.line.double-slash.ccmake.mk");
  for (const line of [blockComment, blockKeyword, blockConstant]) {
    expectLineScope(result, line, "comment.block.ccmake.mk");
    expectNoScopes(result, line, [
      "keyword.",
      "storage.",
      "variable.other.config.",
      "string.quoted.",
      "constant.",
    ]);
  }

  const directivesInString = findLine(edgeResult, "directives_in_string");
  expectNoScopes(edgeResult, directivesInString, [
    "keyword.control.import.",
    "variable.other.config.",
  ]);
});

test("MK escaped strings retain string scope across escape sequences", async () => {
  const result = await tokenizeSource("test/fixtures/mk/edge.mk", MK_SCOPE);
  const escaped = findLine(result, "string escaped");
  const equalsIndex = result.lines[escaped].indexOf("=");
  const quoteStart = result.lines[escaped].indexOf('"', equalsIndex);
  const escapedTokens = result.tokens.filter(
    (token) =>
      token.line === escaped &&
      token.startIndex >= quoteStart &&
      token.endIndex < result.lines[escaped].lastIndexOf(";"),
  );

  for (const token of escapedTokens) {
    assert.ok(
      token.scopes.includes("string.quoted.double.ccmake.mk"),
      `escaped string token ${JSON.stringify(token.text)} lost string scope`,
    );
  }
  expectScope(result, '\\"', "constant.character.escape.ccmake.mk", {
    line: escaped,
  });
  expectNoScopes(result, escaped, ["keyword.control.", "variable.other.config."]);
});

test("MK edge numbers and multi-character operators are tokenized", async () => {
  const result = await tokenizeSource("test/fixtures/mk/edge.mk", MK_SCOPE);

  expectDeepestScope(result, ".5", "constant.numeric.ccmake.mk");
  expectDeepestScope(result, "1.", "constant.numeric.ccmake.mk");
  expectDeepestScope(result, "42", "constant.numeric.ccmake.mk");
  expectDeepestScope(result, "-", "keyword.operator.ccmake.mk", {
    line: findLine(result, "int negative"),
  });
  expectDeepestScope(result, "<=", "keyword.operator.ccmake.mk");
  expectDeepestScope(result, "&&", "keyword.operator.ccmake.mk");
  expectDeepestScope(result, "!=", "keyword.operator.ccmake.mk");
});
