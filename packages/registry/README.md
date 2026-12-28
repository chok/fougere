# @fougere/registry
> One answer per name

`Sources` says which source type is `'sqlite'`, `Generators` which generator is `'ulid'`, `Protocols`
which adapter serves `'graphql'`. Each is a registry: a package answers a question by NAME, and a name
has one answer. Zero dependencies. (A question answered by TYPE — a class that extends a port — is
the other form of the same extension point, read off the class hierarchy at boot.)

## Installation
```bash
pnpm add @fougere/registry
```

## The rule

```ts
const Generators = new Registry<() => string>('generator');

Generators.register('ulid', ulid);     // the answer
Generators.register('ulid', ulid);     // the same answer again: nothing happens
Generators.register('ulid', other);    // refused — The generator 'ulid' is registered twice
Generators.register('ulid', other, { replace: true });   // said: standing in its place is the point
```

## From a project

```ts
// fronds/shop/vocabulary/ulid.ts
export const ulid = Generators.term('ulid', () => …);
```

A term registers nothing: it says what the project teaches. The statement lists them
(`export const vocabulary = [ulid]` in `fronds.ts`), and `@fougere/core` puts them in place together:

```ts
const undo = InstalledTerms.install([ulid]);              // in place of the words the project had, all or none
await InstalledTerms.installFor([ulid], () => boot());    // the same, undone when the boot fails
```

So a project read again after a change starts from its new words alone: one that was removed is gone, and one
that does not start leaves the running app with its own.
