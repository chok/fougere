---
'@fougere/core': minor
---

Inside `Together.run()`, only what the frame can take back runs: a write through what `run()` hands. A write through any other rows — a service's repository, a mirror's pages, an entity the frame does not list — is refused at the call, and so is a call to another frond. A service writing through `Repository<Post>` used to keep its write after the block threw, and on SQLite to hang the call. A deletion cascading onto a listed entity is taken back with the rest.

**Breaking.** A `Together` lists entities only: `Together<[Item], [LineRepository]>` refuses the boot (`together-lists-a-class`), and `run()` hands one list. A service whose writes must stand or fall as one opens its own `Together`.
