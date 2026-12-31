---
'@fougere/container': patch
'@fougere/core': patch
---

- A class of a scope and one of its parent may have the same name: resolving through both was refused as a dependency cycle.
- A container closed twice at the same time closes once, each value after those that use it.
- A boot that is refused leaves the terms the packages had registered themselves.
