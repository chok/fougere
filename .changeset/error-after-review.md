---
'@fougere/error': patch
'@fougere/core': patch
---

- One error has one id, however many times it is read: the log and the caller could name two.
- An error that does not extend `PublicError` stays private in the process that receives it, whatever `kind` it states.
- Anything thrown makes an error, an object that cannot be a text included, and an id always has eight characters.
- It stays private in the app that called too, when the operation declares a public error of the same code.
