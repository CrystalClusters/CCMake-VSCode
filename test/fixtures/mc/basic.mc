// Lexical fixture for the initial MC grammar. It is not executed by tests.
@include "common.mc";

"project": "grammar-fixture";
"output": "build/fixture";
"toolchain": {
    "cc": "gcc";
    "cflags": ["-O2", "-Wall"];
};
"copy": ${ref output};
"sources": ${find ./src -include "*.c" -exclude "*_test.c"};
