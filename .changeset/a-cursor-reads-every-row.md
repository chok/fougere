---
'@fougere/core': patch
'@fougere/adapter-sql': patch
---

Following `endCursor` reads every row once: a page without `orderBy` comes out by key, in memory and in SQL, where rows came out as written and `after` skipped those whose key was smaller. A page `orderBy` sorts hands no `endCursor`, since `after` refuses to follow it, and neither does a list nothing pages.
