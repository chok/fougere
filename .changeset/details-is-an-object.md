---
'@fougere/error': patch
'@fougere/core': patch
'@fougere/adapter-rest': patch
---

- Breaking: `details` of an error is an object. A refused input names its fields under `details.errors`, where `details` was the list itself. Redeploy the processes together.
