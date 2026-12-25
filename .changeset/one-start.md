---
'@fougere/defaults': minor
'@fougere/app': patch
---

Sources that opened are closed when another does not, and when one refuses to close the others still do: a host retrying its start at each request no longer leaves a connection behind each time.

The terminal, the hosts and `fougere check` hand `createApp` the same options, written once (`ProcessOptions`). `declaresStorage` is gone, nothing called it.
