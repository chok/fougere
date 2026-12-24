---
'@fougere/calls': minor
'@fougere/core': minor
'@fougere/cli': minor
---

**The dev panel answers why.** A line is a call made from outside, and picking it shows all it set off: the operations it called, the statements it waited for, a repeated one as one line, the lines it wrote, and the time that is its own. A refusal names its fields, and a failure the line of your project it comes from. `Refused` and `Activity` are filters of `Calls` now, and `Served` says where each operation really answers.

**A new project has it**, at `http://127.0.0.1:4400`.

**What was wrong:**

- When `fougere dev` started again, the panel moved to another port and an open tab was lost. It stays, and goes on with the new app.
- A call that lasts was not shown before its end, and stayed `running` for ever in `fougere logs`.
- **The panel answered whatever name it was reached under, so a site you visit could read your statements and your lines.** It answers this machine by its own names.
- `fougere check` refused every project with `calls()`, since 0.36.0.
- `fougere call`, `ports` and `migrate` opened the panel, and wrote its address in the JSON of `call`.
- A failure was counted twice, and a refusal as one.
- `explain` named the entity where an operation answers a `string`.

`fougere logs` prints the calls a call made under it, with its refusal, its line and its number.

`Facade<PostHandler>.list()` is typed as the page it answers, `{ items, hasMore }`: it was typed as an array, and `posts.length` was `undefined`. **`tsc` now shows the code that read it so.**

`@fougere/core`: `runningCall.current()` is the call the code runs inside, `DispatchEvent.parent` the one a call was made in, and an extension replaced by its name brings its fronds no more. A `CallRecord` has an `id`, a `parent` and `refused` beside `failed`; `calls({ panel })` takes a port and no object.
