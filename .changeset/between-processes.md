---
'@fougere/core': minor
'@fougere/app': patch
---

Three things a process now knows of another one:

- A listener deployed while the announcer runs hears the facts within 30 seconds: the card of a process is read again past that age, where it was read once. A process running several fronds is asked once, and its listeners no longer receive a fact once per frond placed there.
- A named surface answers when its frond is in another process, `/_fougere/call/admin` included, where it answered `NOT_FOUND`. The process serving it has to run this version.
- A fact carrying a field its listener does not declare is heard without it, and a log says which one, where the whole fact was refused. A missing field and a wrong value are still refused.
