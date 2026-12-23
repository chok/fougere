---
"@fougere/cli": minor
"@fougere/testing": patch
"@fougere/calls": patch
---

`fougere call` reads a flag as what its field is, a repeated one as a list, and hands a list its options. A command that refuses exits 1, `serve` and `dev` finish the running calls before they stop, `sync` and `logs` sign what they ask, and every command finds the project from one of its directories. `freeze` records a field as gone (`--dropped post.title`) and refuses a version another one follows. `logs --json` gives `fronds`, a list, in place of `frond`.

What a command prints can be piped: `call` prints JSON, `keys` and `grant` lines of an `.env`, and what is said beside goes to the error output. `fougere --help` lists the commands by the moment one types them, `call post.create --help` the flags of that operation, and a mistyped command, flag or operation is answered with the nearest one. The project of `check`, `graph` and `load` is `--root`, as everywhere, and no longer a word. `ports` shows Fougere's own registries with `--all`. A project created with no app has a `dev` script.

Three commands say what they do: `build-frond` is `pack`, `devtools` is `logs`, `load` is `load-test`. `keys` typed again prints the public key it printed the first time.

`run(app)` of `@fougere/cli` is `new CommandLine(app).run()`.
