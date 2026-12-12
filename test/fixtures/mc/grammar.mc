// Line comment: @include "ignored.mc"; "${ref ignored}" true 123
/* Block comment:
   func main() { return; }
   @{not.a.config.reference}
*/

@include "common/base.mc";

"project": "demo";
"port": 8080;
"ratio": 1.5;
"scale": 2.5E-2;
"enabled": true;
"disabled": false;

"toolchain": {
    "cc": "gcc";
    "cflags": ["-O2", "-Wall"];
};

"defines": ["A", "B",];
"matrix": [[1, 2], [3, 4]];
"items": [
    { "name": "a"; "size": 1; },
    { "name": "b"; "size": 2; },
];

"copy": ${ref toolchain.cc};
"first_flag": ${ref toolchain.cflags[0]};
"src": "./src";
"sources": ${find ./src -include "*.c" -exclude "*_test.c"};
"nested_sources": ${find ${ref src} -include "*.c"};
"quoted_reference": "${ref remains.a.string}";
