---
order: 4
name: Ouro
line: "Python’s syntax, Racket’s metaprogramming, Rust’s speed."
summary: "We’re building Ouro, a statically typed functional language that reads like Python. Its macros let you extend the language the way Racket does, and its compiler, written in Rust, turns every program into a native binary."
backdrop: dark
---

A macro is ordinary Ouro that runs while your program compiles. This one adds a `test` keyword:

```ouro
from macros import Syntax, Use

macro test(use: Use) -> Syntax:
    return quote:
        def {use.name}() -> None:
            {..use.body}
            print("passed " + {use.name})
```

## Quis custodiet ipsos custodes

Lorem ipsum dolor sit amet, consectetur adipiscing elit, sed do eiusmod tempor incididunt ut labore et dolore magna aliqua. Ut enim ad minim veniam, quis nostrud exercitation ullamco laboris nisi ut aliquip ex ea commodo consequat.

Duis aute irure dolor in reprehenderit in voluptate velit esse cillum dolore eu fugiat nulla pariatur. Excepteur sint occaecat cupidatat non proident, sunt in culpa qui officia deserunt mollit anim id est laborum.

## Nullam varius turpis et commodo

Curabitur pretium tincidunt lacus, nulla gravida orci a odio. Nullam varius, turpis et commodo pharetra, est eros bibendum elit, nec luctus magna felis sollicitudin mauris. Integer in mauris eu nibh euismod gravida.

Praesent dapibus, neque id cursus faucibus, tortor neque egestas augue, eu vulputate magna eros eu erat. Aliquam erat volutpat. Nam dui mi, tincidunt quis, accumsan porttitor, facilisis luctus, metus.
