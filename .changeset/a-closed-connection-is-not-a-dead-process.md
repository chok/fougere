---
'@fougere/transport-http': patch
---

A process that asks another for its card on a connection the other one just closed asks again, instead of saying it is unreachable. It happened after about five idle seconds during which the calling process was blocked. An operation is still never sent twice.
