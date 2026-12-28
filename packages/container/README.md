# @fougere/container

> Fougere's DI container

```ts
import { Container } from '@fougere/container';

const container = new Container();
container.register('UserRepository', UserRepository, { lifetime: 'singleton' });
container.register('UserService', UserService, { deps: ['UserRepository'] });

container.resolve<UserService>('UserService');   // new UserService(theRepository)
```

In a Fougere app you write none of it: the scan reads `constructor(private users: UserRepository)`
and registers the class with `deps: ['UserRepository']`. A class carries no decorator and no list of
its own.

## Installation

```bash
pnpm add @fougere/container
```

## Registering

```ts
container.registerValue('Clock', clock);                       // already built: never closed here
container.registerValue('Clock', other);                       // refused — 'Clock' is already registered
container.registerValue('Clock', other, { replace: true });    // said: taking its place is the point
```

A class is built at each `resolve`, or once with `lifetime: 'singleton'`.

## Scopes

- `createScope()` — a child that reads what its parent has. Fougere opens one per frond.
- `extend()` — a child that builds its parent's classes itself: what it registers is what they are handed.

`dispose()` closes the children, then each singleton having a `[Symbol.asyncDispose]` or a
`[Symbol.dispose]`, the latest first. A value it was handed and a class built at each `resolve` belong to
whoever holds them.

---

Part of [Fougere](https://github.com/chok/fougere) — one schema, a gradient from
monolith to distributed, the same user code.
Reference documentation: [the site](https://fougere.dev/).
