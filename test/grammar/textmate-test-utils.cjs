const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const oniguruma = require("vscode-oniguruma");
const vsctm = require("vscode-textmate");

const repositoryRoot = path.resolve(__dirname, "../..");
const packageJson = JSON.parse(fs.readFileSync(path.join(repositoryRoot, "package.json"), "utf8"));

const grammarContributions = new Map(
  packageJson.contributes.grammars.map((grammar) => [
    grammar.scopeName,
    path.resolve(repositoryRoot, grammar.path),
  ]),
);

let registryPromise;
let grammarLoads = 0;

function getRegistry() {
  if (!registryPromise) {
    const wasmBytes = fs.readFileSync(require.resolve("vscode-oniguruma/release/onig.wasm"));
    const wasmBinary = wasmBytes.buffer.slice(
      wasmBytes.byteOffset,
      wasmBytes.byteOffset + wasmBytes.byteLength,
    );
    const onigLib = oniguruma.loadWASM(wasmBinary).then(() => ({
      createOnigScanner(patterns) {
        return new oniguruma.OnigScanner(patterns);
      },
      createOnigString(value) {
        return new oniguruma.OnigString(value);
      },
    }));

    registryPromise = Promise.resolve(
      new vsctm.Registry({
        onigLib,
        loadGrammar: async (scopeName) => {
          const grammarPath = grammarContributions.get(scopeName);
          if (!grammarPath) {
            return null;
          }
          grammarLoads++;
          const source = fs.readFileSync(grammarPath, "utf8");
          return vsctm.parseRawGrammar(source, grammarPath);
        },
      }),
    );
  }
  return registryPromise;
}

async function tokenizeSource(fixturePath, scopeName) {
  const grammarPath = grammarContributions.get(scopeName);
  assert.ok(grammarPath, `grammar is not registered for ${scopeName}`);

  const registry = await getRegistry();
  const grammar = await registry.loadGrammar(scopeName);
  assert.ok(grammar, `failed to load grammar ${scopeName}`);

  const source = fs.readFileSync(path.resolve(repositoryRoot, fixturePath), "utf8");
  const lines = source.replaceAll("\r\n", "\n").split("\n");
  const tokens = [];
  let ruleStack = vsctm.INITIAL;

  lines.forEach((line, lineIndex) => {
    const result = grammar.tokenizeLine(line, ruleStack);
    for (const token of result.tokens) {
      tokens.push({
        line: lineIndex,
        lineText: line,
        text: line.slice(token.startIndex, token.endIndex),
        startIndex: token.startIndex,
        endIndex: token.endIndex,
        scopes: [...token.scopes],
      });
    }
    ruleStack = result.ruleStack;
  });

  return { fixturePath, lines, scopeName, tokens };
}

function findToken(result, text, options = {}) {
  const matches = result.tokens.filter(
    (token) => token.text === text && (options.line === undefined || token.line === options.line),
  );
  assert.ok(
    matches.length > 0,
    `token ${JSON.stringify(text)} not found${
      options.line === undefined ? "" : ` on line ${options.line + 1}`
    } in ${result.fixturePath}`,
  );
  return options.occurrence === undefined ? matches[0] : matches[options.occurrence];
}

function expectDeepestScope(result, text, expectedScope, options = {}) {
  const token = findToken(result, text, options);
  assert.equal(
    token.scopes.at(-1),
    expectedScope,
    `${JSON.stringify(text)} on line ${token.line + 1} should have deepest scope ${expectedScope}`,
  );
  return token;
}

function expectScope(result, text, expectedScope, options = {}) {
  const token = findToken(result, text, options);
  assert.ok(
    token.scopes.includes(expectedScope),
    `${JSON.stringify(text)} on line ${token.line + 1} should include ${expectedScope}; got ${token.scopes.join(", ")}`,
  );
  return token;
}

function expectLineScope(result, lineIndex, expectedScope) {
  const lineTokens = result.tokens.filter(
    (token) => token.line === lineIndex && token.text.trim().length > 0,
  );
  assert.ok(lineTokens.length > 0, `line ${lineIndex + 1} has no non-empty tokens`);
  for (const token of lineTokens) {
    assert.ok(
      token.scopes.includes(expectedScope),
      `line ${lineIndex + 1} token ${JSON.stringify(token.text)} should include ${expectedScope}`,
    );
  }
}

function expectNoScopes(result, lineIndex, scopePrefixes) {
  const unexpected = result.tokens.filter(
    (token) =>
      token.line === lineIndex &&
      scopePrefixes.some((prefix) => token.scopes.some((scope) => scope.startsWith(prefix))),
  );
  assert.deepEqual(
    unexpected.map((token) => ({ text: token.text, scopes: token.scopes })),
    [],
    `line ${lineIndex + 1} exposed protected scopes`,
  );
}

function findLine(result, matcher, options = {}) {
  const fromIndex = options.fromIndex ?? 0;
  const lineIndex = result.lines.findIndex(
    (line, index) =>
      index >= fromIndex &&
      (options.startsWith ? line.trimStart().startsWith(matcher) : line.includes(matcher)),
  );
  assert.notEqual(lineIndex, -1, `line containing ${JSON.stringify(matcher)} not found`);
  return lineIndex;
}

function getGrammarLoadCount() {
  return grammarLoads;
}

module.exports = {
  expectDeepestScope,
  expectLineScope,
  expectNoScopes,
  expectScope,
  findLine,
  findToken,
  getGrammarLoadCount,
  tokenizeSource,
};
