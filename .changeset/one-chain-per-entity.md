---
'@fougere/core': minor
---

A repository read inside `Transaction.run()` sees the rows as the transaction does, listed or not. On SQLite it waited forever for the one connection the transaction holds.

A write by any other way than what `run()` hands is still refused. An app asking for a `Transaction` on a runtime with no async context, a Worker without `nodejs_compat` or a browser, is refused at boot: it was warned and its transactions ran one at a time.

`Ambient` is `degraded` and `slot`: `enterFrame` and `beforeAnnounce` are gone.
