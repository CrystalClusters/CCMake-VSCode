// Line comment: func @include @{} "string" 123
/* Block comment:
   func main() -> void { return; }
   const string hidden = "value";
*/

@include "project.mc";
@import func helper from "lib.mk";
@import func compile, link from "rules/common.mk";
@import func compile as gcc_compile from "rules/gcc.mk";

const string project = "demo";
int jobs = 8;
float scale = 2.5E-2;
bool verbose = false;
list<string> flags = {"-O2", "-Wall"};

func helper(string source) -> list<string> {
    if (source == "") {
        return {};
    }
    return {source};
}

func main() -> void {
    list<string> sources = find_files("*.c", {"src"});
    info("cc: %s", @{toolchain.cc});

    if (!file_exists(@{output}) || file_newer("src/main.c", @{output})) {
        mkdir(dirname(@{output}));
    }

    for (string source in sources) {
        if (source == "skip.c") {
            continue;
        }
    }

    while (jobs >= 1 && flags != {}) {
        jobs += 1;
        break;
    }

    command(
        @{toolchain.cc},
        @{toolchain.cflags} + sources + {"-o", @{output}},
        "src",
        {"CC=gcc"}
    );
    copy("from", "to");
    move("from", "to");
    remove("old");
}
