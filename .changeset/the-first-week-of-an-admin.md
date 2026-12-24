---
'@fougere/core': minor
'@fougere/defaults': minor
'@fougere/schema': minor
'@fougere/cli': minor
'@fougere/app': minor
'@fougere/admin': minor
'@fougere/auth-better': minor
---

**`fougere check` says everything the app would refuse to start on.** It said `Nothing to report` of a project `fougere dev` refused. It starts nothing and opens no database, so it runs in a CI with no variable set. Expect it to report on projects where it was silent. `bootRefusals(options)` is the same reading for a boot of your own.

**The admin panel, for whoever uses it a whole week:**

- A date typed in a form is saved. It was refused for having no zone; it is now the one of whoever types, here and in `useFormFor`.
- What a project adds to its `User`, a `role`, comes back with the session, so the `check` of the docs lets an administrator in. A sign-up may never send it.
- Somebody signed in who may not enter reads who they are signed in as, and may sign in as someone else. The form stayed there, without a word.
- A session that ends while somebody types opens the sign-in over the page, and what was typed is kept.
- Deleting several rows asks first, then says how many were refused and why.
- A `writeOnly()` field says, where it is edited, that its value is not shown and would be replaced.
- **A name in `resources` that the app does not have refuses the start**, `admin-name-unknown`. It changed nothing, in silence.
- Without a class that extends `Admin`, the start says which one to write and where.

**`fougere call order.create --help` lists the references**, `--customer-id`: they were required and unnamed.

**A word that admits nothing is refused**: `text({ min: 120, max: 1 })`.
