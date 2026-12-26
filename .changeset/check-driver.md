---
'@fougere/cli': patch
'@fougere/defaults': patch
'@fougere/core': patch
'@fougere/adapter-sql': patch
---

`fougere check` names the driver a database needs and nobody installed, where it said "Nothing to report" of a project that could not start. It still opens nothing, and asks for no variable of the environment.
