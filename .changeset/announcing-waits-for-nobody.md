---
'@fougere/core': patch
---

Announcing a fact with `Emit<T>` no longer waits for a process that does not answer. Each announcement asked it again whether it listens, and waited up to the transport's timeout, ten seconds by default, before serving even the listeners of its own process. `Emit<T, A>` still waits, since it needs every answer.
