---
'@fougere/core': patch
'@fougere/cli': patch
---

`fougere graph` says which facts tie two fronds, and when one goes to another process: `blog  local  → mail (postPublished, to another process)`. Nothing states it: a frond announces with `Emit<T>`, another listens with `Fact<T>`.
