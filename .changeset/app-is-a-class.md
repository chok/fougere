---
'@fougere/core': minor
---

`App` is a class, whose methods hold their code: following `app.drain` from an editor lands on what it does.

- Breaking: a method of the app is called on it. `const { dispatch } = app` and `{ ...app }` lose the app they came from; write `app.dispatch(call)`.
- Breaking: a module of core answers `events()`, who listens and how an event is delivered, in place of `answers()`, any member of the app.
