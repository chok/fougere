---
'@fougere/error': patch
---

- An error received with a number or an object where a text is expected keeps it as text: its `code` and its `trackingId` were lost.
