---
'@fougere/nuxt': minor
'@fougere/app': minor
'@fougere/react': minor
'@fougere/svelte': minor
'@fougere/core': minor
---

`useQuery` under Nuxt keeps the rows of each search apart: two that began alike used to change each other, and a page could show the rows of the search made before it. It is read without `await` too. Its `error` is the `FougereError` the app wrote, with its `code` and `id`, and a row nobody finds makes the page a 404.

A call is typed by its operation: a parameter of another name, a filter on a field the rows do not have, and a query that deletes or writes a row no longer compile. The codes of an operation now hold what its collectors refuse, `UNAUTHORIZED`, and `BAD_REQUEST` for a command.

A form that edits a row opens on its date and on its reference, however many rows the target holds; `values` holds a date as the text of its control, no longer as a `Date`. A refusal shown under its field is no longer in `error` too, and a double click sends once.

When somebody else is signed in, or nobody any more, `refresh()` of `useCurrentUser` reads again what is on screen. A query that is refused no longer keeps its rows, in React and Svelte as under Nuxt.
