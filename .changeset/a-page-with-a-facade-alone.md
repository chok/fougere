---
'@fougere/schema': minor
---

A page importing a facade and no entity loads in `dev`: `pluralize` was CommonJS, which a browser refused. Its ES module replaces it; the one entity name it spells otherwise is `Canvas`, whose table becomes `canvases`.
