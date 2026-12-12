// Lexical fixture for the initial MK grammar. It is not executed by tests.
@include "project.mc";
@import func helper from "lib.mk";

const string project = "grammar-fixture";

func main() -> void {
    list<string> sources = {"main.c"};
    if (file_exists(@{project})) {
        info("%s", project);
    }
}
