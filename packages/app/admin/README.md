# @fougere/admin

An admin panel from one line of config. The app serves it, and nothing is installed beside it: no React, no bundler.

```ts
// fougere.config.ts
fronds: { admin: { extends: '@fougere/admin' } },
```

```ts
// fronds/admin/services/ShopAdmin.ts
import { ForbiddenError, type InvocationContext } from '@fougere/core';
import { Admin } from '@fougere/admin';

export default class ShopAdmin extends Admin {
  override title = 'Fern & Co';

  check({ state }: InvocationContext) {
    if (state.user?.role !== 'admin') throw new ForbiddenError('Administrators only.');
  }
}
```

`/admin` lists, searches, filters and edits what the app serves, and runs its other operations as buttons. To draw some
of it yourself in a React app, `<FougereAdmin>` is the same panel as a component, from `@fougere/admin/react`.

[Documentation](https://fougere.dev/docs/serve/admin)

---

Part of [Fougere](https://github.com/chok/fougere) — one schema, a gradient from
monolith to distributed, the same user code.
