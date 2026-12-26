# @fougere/lock

## 0.41.0

### Patch Changes

- Updated dependencies [cf37b3c]
- Updated dependencies [87b0d87]
  - @fougere/core@0.41.0
  - @fougere/schema@0.41.0

## 0.40.0

### Patch Changes

- Updated dependencies [ffa0bc2]
  - @fougere/core@0.40.0
  - @fougere/schema@0.40.0

## 0.39.0

### Patch Changes

- Updated dependencies [920b1ce]
- Updated dependencies [2774920]
- Updated dependencies [a61cfb5]
  - @fougere/core@0.39.0
  - @fougere/schema@0.39.0

## 0.38.0

### Patch Changes

- Updated dependencies [02a30fd]
- Updated dependencies [06658c0]
- Updated dependencies [17346b8]
  - @fougere/core@0.38.0
  - @fougere/schema@0.38.0

## 0.37.0

### Patch Changes

- Updated dependencies [c8cb3a3]
- Updated dependencies [cc5b6f5]
  - @fougere/core@0.37.0
  - @fougere/schema@0.37.0

## 0.36.0

### Patch Changes

- Updated dependencies [bdf1e82]
- Updated dependencies [efde83b]
- Updated dependencies [1bc0272]
  - @fougere/core@0.36.0
  - @fougere/schema@0.36.0

## 0.35.2

### Patch Changes

- Updated dependencies [9f2bcf9]
  - @fougere/core@0.35.2
  - @fougere/schema@0.35.2

## 0.35.1

### Patch Changes

- Updated dependencies [93fa8b3]
  - @fougere/core@0.35.1
  - @fougere/schema@0.35.1

## 0.35.0

### Minor Changes

- 47fcbf1: An extension answering `targetLocks` writes `whileReferencing` and `whileDeleting`, which were `whileNamed` and `whileLeaving`: the first runs while a row is written that references the targets, the second while they are deleted. An app that only lists `lock()` changes nothing.

### Patch Changes

- Updated dependencies [47fcbf1]
- Updated dependencies [e5c43bc]
- Updated dependencies [78b58d3]
- Updated dependencies [a85bc9d]
- Updated dependencies [2e0175c]
- Updated dependencies [0e29cf9]
  - @fougere/core@0.35.0
  - @fougere/schema@0.35.0

## 0.34.0

### Patch Changes

- Updated dependencies [b51d610]
  - @fougere/core@0.34.0
  - @fougere/schema@0.34.0

## 0.33.0

### Minor Changes

- fac750a: What makes a write naming a row and the deletion of that row wait for each other, when two sources hold them, is a package: `platform: [lock()]` of `@fougere/lock`. Every app with two sources had it, its `fougere_targets` table and its cost.

  Without it a reference across two sources is still checked before the write and a deletion still refused; the boot says that the two at the same instant are not (`reference-not-locked`). An app that had it and keeps it adds the line. One that does not may drop its `fougere_targets` table.

  An extension may bring locks of its own: `Extension.targetLocks`.

### Patch Changes

- Updated dependencies [f177e3e]
- Updated dependencies [de09317]
- Updated dependencies [d92cc64]
- Updated dependencies [f25f575]
- Updated dependencies [4bcb80e]
- Updated dependencies [65216b3]
- Updated dependencies [71cba61]
- Updated dependencies [833e4ca]
- Updated dependencies [93fe6ba]
- Updated dependencies [34d9bd6]
- Updated dependencies [e6e3d65]
- Updated dependencies [efae65c]
- Updated dependencies [d9cd601]
- Updated dependencies [0c633ef]
- Updated dependencies [fac750a]
- Updated dependencies [aca6553]
- Updated dependencies [dd75015]
- Updated dependencies [310b2a8]
- Updated dependencies [43499a6]
- Updated dependencies [6375950]
- Updated dependencies [b23a505]
- Updated dependencies [a611dc2]
- Updated dependencies [d83e11e]
- Updated dependencies [8631b6b]
- Updated dependencies [2390750]
  - @fougere/core@0.33.0
  - @fougere/schema@0.33.0
