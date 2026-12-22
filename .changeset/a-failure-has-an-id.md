---
'@fougere/error': minor
'@fougere/core': minor
'@fougere/log': minor
'@fougere/observability': minor
'@fougere/calls': minor
'@fougere/adapter-rest': minor
'@fougere/adapter-graphql': patch
---

A failure has an id, the same in the log of every process it went through and in what the caller received: `#3fa9c1d2` in the logs, `id` on the error a page reads. It is written whole once, where it broke, and in one line without a stack elsewhere, where one bug behind another process used to print four stacks that nothing tied together.

The id comes back with the error, so nothing is installed for it. `observability()` puts it on the span, as `fougere.failure`, and the panel's calls carry it. A refusal has none.
