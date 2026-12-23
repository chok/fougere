# admin-panel

The admin panel a project gets from one line, over a shop of two fronds:

```ts
fronds: { admin: { extends: '@fougere/admin' } },
```

```bash
pnpm -C demos/admin-panel dev      # then http://127.0.0.1:4100/admin
```

`fronds/admin/services/ShopAdmin.ts` says who may enter and what the panel is called. Nothing else is written for it:
the lists, the forms, the search, the buttons (`Ship`, `Refund`) and the orders under a customer are read off the app.
