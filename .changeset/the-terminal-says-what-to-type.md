---
'@fougere/cli': minor
'@fougere/core': minor
'@fougere/adapter-sql': minor
---

**`fougere add frond billing --entity Invoice` and `fougere add app next`** put one more piece in a project that exists. `fougere new` refuses inside one, where it wrote a second project in the first.

**A command says what to type next.**

- Outside a project, every command refuses and exits 1. `explain`, `check`, `migrate` and `dev` answered as if the project were empty.
- `call` to a process that is not started names it, its address and the command that starts it, where it printed thirty lines of stack. A bug prints where it went through your files.
- `call` corrects a name, as `explain` does, and says that nothing is kept once it wrote something in a project with no `sources:`, instead of at every command.
- `migrate` marks a dropped column apart, with how many rows hold something in it. `--json` has them under `losses`.
- `--help` is one form for every command, with an example.

**`fougere dev` starts again when `fougere.config.ts` or `fronds.ts` changes**, and, once a database held it back, as soon as `fougere migrate` has run.

`logs` and `load-test` look where the project answers: 4100 for its fronds, 3000 when it has an app. `load-test --json` writes no file.
