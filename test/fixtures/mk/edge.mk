// func @include @{hidden.path} "not a string" 123
/* if else for while return false 456 */

string escaped = "quote: \"still string\" slash: \\ newline: \n";
string directives_in_string = "@include @import @{hidden.path} func";
float leading = .5;
float trailing = 1.;
int negative = -42;

func comparison(int left, int right) -> bool {
    return left <= right && left != right;
}
