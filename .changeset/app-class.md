---
'@fougere/core': patch
'@fougere/compiler': patch
---

- Breaking, for who reads descriptors: `AppClass` answers what core recognizes in a class (`isRepository()`, `entities`, `fields`, `view`), in place of `isRepository`, `isCollect`, `isPresent`, `entitiesKeptBy`, `getPresenterFields`, `viewsOf` and `viewIn`; `Key.fromDependency` and `Key.toDependency` replace `keyOf` and `parsed`.
