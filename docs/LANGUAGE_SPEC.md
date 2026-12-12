# CCMake 语言规范摘要

本文记录 VS Code 扩展实现所依据的 MC 与 MK 语法，不替代上游编译器实现。资料取自 CCMake 上游仓库提交 `0946c8135d7f2cc0b9e5fcf3bd17adc5fe1d5558`（2026-12-12 核对）：

- [MC 语法参考](https://github.com/CrystalClusters/CCMake/blob/0946c8135d7f2cc0b9e5fcf3bd17adc5fe1d5558/docs/MC%E8%AF%AD%E6%B3%95%E5%8F%82%E8%80%83.md)
- [MK 语法参考](https://github.com/CrystalClusters/CCMake/blob/0946c8135d7f2cc0b9e5fcf3bd17adc5fe1d5558/docs/MK%E8%AF%AD%E6%B3%95%E5%8F%82%E8%80%83.md)
- [用户手册与编码约定](https://github.com/CrystalClusters/CCMake/blob/0946c8135d7f2cc0b9e5fcf3bd17adc5fe1d5558/docs/%E7%94%A8%E6%88%B7%E6%89%8B%E5%86%8C.md)
- [上游 MC/MK 示例与测试](https://github.com/CrystalClusters/CCMake/tree/0946c8135d7f2cc0b9e5fcf3bd17adc5fe1d5558/tests/data)

上游文档是语义依据；当前 VS Code 语法文件只是基础词法高亮，并不实现这些规则的完整解析或验证。

---

# MC

## MC-1. 定位

`.mc` 是声明式配置格式，只描述数据。它不包含控制流、函数或外部动作。MK 通过 `@{路径}` 读取已经解析的 MC 数据。

## MC-2. 确认的文件结构

上游给出的结构为：

```text
file        := statement*
statement   := include | field
include     := "@include" string ";"
field       := string ":" value ";"
value       := string | number | "true" | "false"
             | object | array | builtin
object      := "{" (string ":" value ";")* "}"
array       := "[" (value (","? value)*)? ","? "]"
builtin     := "${" ("ref" | "find") ... "}"
```

文件可以只包含字段，也可以包含零个或多个顶层 `@include`，随后包含字段。

## MC-3. 确认的词法

### 注释与空白

- `//` 到行尾是行注释。
- `/* ... */` 是可跨行的块注释，不嵌套。
- 注释等价于空白，不产生配置值。
- 源文件使用 UTF-8。

### 键名

- 键必须是双引号字符串。
- 内容的完整形式是 `[A-Za-z_][A-Za-z0-9_]*`。
- ASCII 且大小写敏感，不能以数字开头。
- 顶级字段与嵌套对象成员使用相同键名规则。
- `.` 和 `[n]` 是访问路径语法，不属于键名。

### 字符串

- 使用双引号包围，且不能跨行。
- 上游参考和词法实现都不处理反斜杠转义；反斜杠是普通字符。
- 字符串内容中不能出现另一个双引号。

### 数字

- 只接受十进制。
- 负数形式包含前导 `-`；不支持前导 `+`。
- 整数至少有一位数字；小数点在存在时至少跟一位数字。
- 可带 `e` 或 `E` 指数，指数可带 `+` 或 `-`。
- 不接受十六进制、八进制、二进制、`nan` 或 `inf`。
- 整数映射为 64 位有符号整数，超出范围报错；小数映射为 `double`。

### 布尔值

仅 `true` 和 `false`，大小写敏感。

## MC-4. 确认的值与容器规则

| MC 类型 | 写法                         | MK 读取结果            |
| ------- | ---------------------------- | ---------------------- |
| string  | `"text"`                     | `string`               |
| int     | `42`                         | `int`                  |
| float   | `3.14`                       | `float`                |
| bool    | `true` / `false`             | `bool`                 |
| object  | `{ ... }`                    | 只能按路径读取具体成员 |
| array   | `[ ... ]`                    | 同质 `list<T>`         |
| builtin | `${ref ...}` / `${find ...}` | `string`               |

对象成员写成 `"键": 值;`：

- 可以嵌套。
- 成员顺序保留。
- 空对象写成 `{}`。
- 同一对象内重复键按出现顺序覆盖。
- 顶层字段对象执行浅合并。
- 对象中的成员对象采用整体替换，不递归合并。
- 数组元素采用整体替换，不递归合并。

数组规则：

- 元素以逗号分隔，也允许相邻元素之间只用空白。
- 允许尾逗号。
- 支持嵌套数组以及数组中的对象。
- 空数组写成 `[]`。
- 元素顺序保留。
- 混合类型数组不能作为同质列表读取。

## MC-5. 确认的 `@include`

- 只接受双引号字面量路径。
- 路径可相对当前文件，也可为绝对路径。
- 扩展名不强制为 `.mc`。
- `@include` 只能出现在文件顶层，并以分号结束。
- 被包含文件先于当前文件解析。
- 多个 include 按出现顺序解析；同一路径只解析一次。
- 循环 include 报错并给出循环链。
- 优先级从低到高是：更早的 include、较晚的 include、当前文件。

## MC-6. 确认的动态值

`${...}` 只在不加引号的值位置求值。顶层字符串 `"${ref x}"` 是普通字符串。

### `${ref 路径}`

- 读取当前已解析的配置树。
- 结果按字符串写入当前字段。
- string、int、float、bool 和 array 可以序列化；数组元素以单个空格连接。
- object 不能直接字符串化。
- 路径示例包括 `toolchain.c` 和 `defines[0]`。

### `${find ...}`

形式为：

```text
${find <目录...> -include <模式...> [-exclude <模式...>]}
```

- 参数以空白分隔，双引号可以保护含空格的参数。
- `-include` 指定包含白名单，`-exclude` 指定排除名单。
- 通配符支持 `*` 和 `?`。
- 可嵌套 `${ref}` 和 `${find}`。
- 只返回文件，不返回目录。
- 结果去重、排序，并以单个空格连接。
- 相对目录按当前工作目录解析。
- 没有匹配时返回空字符串。

## MC-7. 确认的覆盖与错误

- 命令行 `-D` 覆盖在所有 MC 文件解析完成后应用，值按字符串写入，优先级最高。
- 非法键名、缺冒号、缺分号、括号不匹配、未闭合字符串/注释和未知 `@` 指令都是错误。
- 不存在的 `${ref}` 路径是错误。
- `${ref}` 引用对象是错误。
- 不存在的 `${find}` 目录会跳过；解析失败不会发布半成品配置。
- 文件中出现 NUL 字节会被视为疑似二进制文件并拒绝。

## MC-8. 尚未在规范层确定的问题

- `${find}` 的 `*`/`?` 是否受宿主文件系统大小写规则影响，上游参考没有给出跨平台统一说明。
- `${find}` 未列出的扫描深度上限目前只在上游 MK 的 `CCMAKE_MK_MAX_FIND_DEPTH` 和内部实现中出现，MC 文档没有完整展开。
- TextMate 规则已用 nested `${find ${ref ...} ...}` fixture 验证一层嵌套；更复杂嵌套由同一递归规则处理，但成功着色仍不代表表达式可求值。

---

# MK

## MK-1. 定位与入口

`.mk` 是脚本语言。固定入口是：

```c
func main() -> void
```

- 缺少 `main` 时报告“缺少入口 main”。
- `main` 必须无参数并返回 `void`，不能指定其他入口。
- 动作按源码顺序立即执行；没有并发调度。
- 源文件使用 UTF-8。

## MK-2. 确认的文件结构

```text
module      := top_item*
top_item    := include | import | var_decl | func_decl
```

- `@include` 引入 `.mc` 配置。
- `@import` 引入其他 `.mk` 函数。
- 顶层还可以有变量和函数声明。
- 其他语句不能直接出现在模块顶层。
- 普通语句以 `;` 结束，代码块使用 `{}`。

## MK-3. 确认的词法

### 注释

- `//` 到行尾是行注释。
- `/* ... */` 是可跨行块注释，不嵌套。

### 关键字

```text
string int float bool void list
const if else for in while break continue
func return @include @import from as true false
_
```

标识符由字母、数字和下划线组成，不能以数字开头，大小写敏感。保留字不能作为变量名或函数名。

### 数字

支持：

```text
42
0
3.14
.5
1.
1e3
2.5E-2
```

- 只接受十进制。
- 负号是一元运算符；`-9223372036854775808` 按 `INT64_MIN` 处理。
- `123abc` 与 `1.2.3` 是词法错误。
- 超出 64 位有符号整数范围报错。

### 字符串

- 双引号包围，不能跨行。
- 支持 `\\`、`\"`、`\'`、`\n`、`\r`、`\t`、`\a`、`\b`、`\f`、`\v` 和 `\0`。
- `\0` 产生 NUL 字节，内部长度字段负责记录字符串长度。
- 其他转义序列报错。

### 配置引用

```c
@{toolchain.cc}
@{cflags}
@{defines[0]}
@{toolchain.include[1]}
```

- 花括号内只允许标识符字符、`.`、`[` 和 `]`。
- 不允许空白或换行。
- `@{}` 与未闭合引用报错。
- 读取 MC 中已解析字段，并保留数字、数组等原有类型。

## MK-4. 确认的类型与变量

| 类型      | 说明                     |
| --------- | ------------------------ |
| `void`    | 只用于函数返回类型       |
| `bool`    | 布尔                     |
| `int`     | 64 位有符号整数          |
| `float`   | `double`                 |
| `string`  | 字符串                   |
| `list<T>` | 同质列表，不支持嵌套列表 |

变量规则：

- 声明包含类型、名字和初始值，例如 `int jobs = 8;`。
- `const` 变量声明后不能重新赋值。
- 模块级变量在模块内可见；局部变量只在当前代码块或函数内可见。
- 未声明、重复声明和类型不匹配由 Semantic 阶段报错。
- `=` 赋值；`+=` 对数值累加，对列表追加一个元素。
- 有返回值的调用必须赋给变量，或用 `_` 丢弃。
- 空列表 `{}` 的元素类型由声明或函数返回类型确定。

## MK-5. 确认的运算符

优先级从高到低：

| 级别 | 运算符                         | 结合性 |
| ---- | ------------------------------ | ------ |
| 1    | 调用 `()`、索引 `[]`、成员 `.` | 左     |
| 2    | 一元 `!`、`-`、`+`             | 右     |
| 3    | `*`、`/`、`%`                  | 左     |
| 4    | `+`、`-`                       | 左     |
| 5    | `<`、`>`、`<=`、`>=`           | 非链式 |
| 6    | `==`、`!=`                     | 左     |
| 7    | `&&`                           | 左     |
| 8    | `\|\|`                         | 左     |

- `+` 支持数值加法、字符串拼接和同类型列表连接。
- `-`、`*`、`/`、`%` 用于数值。
- 比较返回 `bool`。
- `&&` 和 `||` 短路求值。
- 不支持链式比较，没有隐式类型转换。
- 赋值只能是语句，不能作为表达式。

## MK-6. 确认的列表规则

```c
list<string> files = {"a.c", "b.c"};
files += "c.c";
string first = files[0];
int n = len(files);
string all = join(files, ",");
```

- 索引从 0 开始，越界是运行时错误。
- `list<T>` 只能保存 `T` 类型元素。
- `list<T> + list<T>` 连接两个列表。
- `list<T> += T` 追加一个元素。
- 列表字面量 `{}` 不能嵌套列表。

## MK-7. 确认的控制流与函数

控制流：

- `if`/`else if`/`else` 的条件必须是 `bool`。
- `while` 条件必须是 `bool`。
- `for (T item in list)` 遍历同质列表，循环变量类型必须匹配元素类型。
- 支持 `break` 和 `continue`。
- `return;` 只用于 `-> void`。
- 非 void 函数的所有路径必须返回值。

函数：

```c
func name(type param, ...) -> return_type {
    ...
}
```

- 返回类型必须显式声明。
- 参数按值复制。
- 支持递归。
- 可调用同模块函数或已导入函数。
- 函数内可访问模块级变量和 `@{...}`。
- 不支持闭包、函数指针、匿名函数或动态调用。

## MK-8. 确认的模块导入

```c
@include "config/project.mc";

@import func compile from "rules/compile.mk";
@import func compile, link from "rules/common.mk";
@import func * from "utils/helpers.mk";
@import func compile as gcc_compile from "rules/gcc.mk";
```

- `@include` 读取 MC 配置。
- `@import` 只导入指定函数、全部函数或带别名的函数。
- 模块级变量不跨模块导出。
- 循环导入报错。

## MK-9. 确认的动作

`mkdir`、`copy`、`move`、`remove`、`command` 都是 void 函数，调用即执行，失败即终止脚本。

```c
command(program, args)
command(program, args, cwd)
command(program, args, cwd, env)
```

- `program` 是路径或 PATH 中的名字。
- `args` 是 `list<string>`，直接传参，不经过 shell。
- `cwd` 是可选工作目录。
- `env` 是可选 `list<string>`，元素形如 `"K=V"`。
- `mkdir` 创建目录。
- `copy` 和 `move` 接收源、目标路径。
- `remove` 删除文件或空目录。
- 文件动作按当前工作目录解析，不执行通配符展开。

## MK-10. 确认的内建函数

| 名称          | 签名或结果                                         |
| ------------- | -------------------------------------------------- |
| `len`         | `len(list<T>) -> int`                              |
| `join`        | `join(list<string>, string) -> string`             |
| `subst`       | `subst(from, to, text) -> string`                  |
| `patsubst`    | `patsubst(pattern, replacement, text) -> string`   |
| `basename`    | `basename(string) -> string`                       |
| `dirname`     | `dirname(string) -> string`                        |
| `host_info`   | `host_info(string) -> string`                      |
| `find_files`  | `find_files(string, list<string>) -> list<string>` |
| `file_exists` | `file_exists(string) -> bool`                      |
| `file_mtime`  | `file_mtime(string) -> int`                        |
| `file_newer`  | `file_newer(string, string) -> bool`               |

`patsubst` 按 make 的 `patsubst` 规则处理：按空白拆分单词，输出之间使用单个空格；pattern 和 replacement 中第一个 `%` 是通配符；未匹配单词原样保留。

`find_files` 支持 `*`/`?`，返回排序、去重后的文件路径列表，受 `CCMAKE_MK_MAX_FIND_DEPTH` 约束。

## MK-11. 确认的执行策略

以下环境变量在 Program 初始化时读取，值 `0` 表示不限制：

| 环境变量                          | 作用                      |
| --------------------------------- | ------------------------- |
| `CCMAKE_MK_MAX_STEPS`             | Configure 最大执行步数    |
| `CCMAKE_MK_MAX_RECURSION_DEPTH`   | 函数调用深度策略          |
| `CCMAKE_MK_MAX_CONFIGURE_TIME_MS` | Configure 最大 CPU 时间   |
| `CCMAKE_MK_MAX_FIND_DEPTH`        | `find_files` 最大目录深度 |
| `CCMAKE_MK_MAX_OUTPUT_CAPTURE`    | 单进程输出捕获上限        |

## MK-12. 尚未在规范层确定的问题

- 上游“所有内建函数如下”的章节列出 `error`，但示例还使用 `info`；该快照没有在同一总表中给出 `info` 的完整签名和副作用说明。
- 动作章节的部分示例省略语句分号，而总体语法规则规定普通语句以 `;` 结束。后续实现应以上游解析器和测试为最终依据。
- `.mk` 与 Makefile 扩展的文件关联冲突是 VS Code 层面问题，不是 MK 语言语义；因此插件要求按工作区显式配置 `files.associations`。

---

# 规范维护规则

后续完整语法实现必须分别使用独立测试样例验证 MC 与 MK。任何从上游实现新推导出的行为都应先补充到本文，并记录对应提交或测试出处。不得把 MK 的函数、控制流、动作或类型规则加入 MC，也不得把 MC 的声明式对象/数组语法直接当成 MK 列表/块语法。

## TextMate 高亮覆盖与边界

Phase 2 的真实 tokenization 测试覆盖：

- MC 与 MK 独立根作用域；
- MC 顶层/嵌套对象、嵌套数组、布尔、整数、浮点、科学计数法、字符串、行/块注释、`@include`、`${ref}`、`${find}`、include 选项和 nested builtin；
- MK 函数声明与调用、基本类型、`list<T>`、变量与常量、控制流、`@include`、`@import`、`@{...}`、内建函数、动作、运算符、转义字符串、数值和嵌套代码块；
- 注释优先级，以及字符串内 directive/关键字/配置引用不能被错误高亮。

TextMate 只负责词法着色，不验证类型、函数签名、控制流完整性、配置路径存在性或运行行为。未闭合字符串/注释、非法 token 和更复杂嵌套仍不会产生编译器级诊断。
