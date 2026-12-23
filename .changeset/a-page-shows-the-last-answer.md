---
'@fougere/app': patch
'@fougere/react': patch
'@fougere/svelte': patch
'@fougere/nuxt': patch
---

- A command refreshes a list that two components show, even once one of them is gone.
- A form opened on a row keeps its `null`, where the field's default took its place and was saved with the rest.
- A page that could not read the app's card at its first call asks again at the next one, so its dates are dates without a reload.
- An answer that arrives after a later question is dropped: `useQuery` in React and Svelte, and the search of a reference field on the three hosts.
- An app that refuses to boot after `configureFougere()` replaced it no longer takes the new one with it.
- `fougere.config.ts` is read at the root the host names (`FOUGERE_ROOT`) when none is found from the directory the app runs in.
