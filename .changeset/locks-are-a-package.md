---
'@fougere/lock': minor
'@fougere/core': minor
'@fougere/defaults': minor
---

What makes a write naming a row and the deletion of that row wait for each other, when two sources hold them, is a package: `platform: [lock()]` of `@fougere/lock`. Every app with two sources had it, its `fougere_targets` table and its cost.

Without it a reference across two sources is still checked before the write and a deletion still refused; the boot says that the two at the same instant are not (`reference-not-locked`). An app that had it and keeps it adds the line. One that does not may drop its `fougere_targets` table.

An extension may bring locks of its own: `Extension.targetLocks`.
