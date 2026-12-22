---
'@fougere/core': minor
---

`logLevel` decides what the console prints, and nothing else: a destination receives every line, `debug` included. `fougere call`, which prints from `warn` up, used to take every `info` away from an audit. A destination that wants less reads `line.level`.

A class standing in front of `Logger` stands in front of its children too: `child()` handed back a bare logger, so a masked token came out in clear from `logger.child('job')`.
