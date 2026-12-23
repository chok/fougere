---
'@fougere/core': patch
---

Deleting a row asks the processes whose rows may name it, and no other. Every declared process was asked twice for every deletion, so one that was down refused the deletion of a row nothing in it could name.
