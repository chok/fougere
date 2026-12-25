---
'@fougere/log': minor
'@fougere/state-session': minor
'@fougere/workflow': minor
'@fougere/adapter-sql': minor
'@fougere/core': patch
---

`file()` listed twice writes to both files, where the last one alone was written. Lines are in the order they were written, and an error in a line keeps its message, its stack and its cause, where it was `{}`.

Two requests of one visitor that write at the same time both keep what they wrote in the session. Its cookie lasts as long as the session, 30 days when nothing says, where it went with the browser.

A call kept for later that fails says so, and one process alone makes it. Two containers no longer drive the same release, both being process 1.

`update(id, change)` runs on D1: the row is written if it is still what was read, and read again otherwise.
