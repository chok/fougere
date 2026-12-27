# @fougere/error

One base class, and who may read what extends it.

```ts
import { ConflictError } from '@fougere/core';

export class SoldOutError extends ConflictError {
  static override readonly code = 'SOLD_OUT';
}

throw new SoldOutError('No seat left for this show.', { details: { waitingList: 12 } });
```

- `FougereError` — something was known to be wrong. A caller reads `Internal error`, the log reads it whole.
- `PublicError` — its caller may read it. Each kind is one: `NotFoundError`, `ConflictError`, `ForbiddenError`…
- `OutageError` — a `PublicError` somebody has to be told about: what serves it does not answer.

`@fougere/core` exports all of it. This package exists for what sits under core.
