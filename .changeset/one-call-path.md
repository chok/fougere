---
'@fougere/core': patch
---

What a middleware writes in `context.invocation` reaches the handler wherever it runs. It did when the frond answered in another process, and was ignored when it answered in this one.
