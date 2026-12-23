# @fougere/lock

A write that names a row and the deletion of that row wait for each other, when two databases hold them.

```ts
// fougere.config.ts
import { defineFougere } from '@fougere/core';
import { lock } from '@fougere/lock';

export default defineFougere({
  platform: [lock()],
});
```

In one SQL database a foreign key does it, and this package has nothing to add. When you need it, and what it
costs: [Several databases](https://fougere.dev/docs/data/several-databases#when-a-write-and-a-deletion-meet).
