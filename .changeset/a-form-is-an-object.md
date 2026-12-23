---
'@fougere/app': minor
'@fougere/admin': patch
'@fougere/react': patch
'@fougere/svelte': patch
'@fougere/nuxt': patch
'@fougere/next': patch
---

- `new EntityForm(Product)` is the form an entity gives: `fields`, `opening(initial)`, `payload(values)`, `validate(values)` and `errorsIn(failure)` are what `formFieldsOf`, `openingOf`, `payloadOf` and `errorsByField` were. `new EntityTable(Product).columns` replaces `tableColumnsOf`.
- A host of your own is written with `FacadeOperation`, `mountedReads`, `ResultPage`, `Choices` and `CurrentSession`, from `@fougere/app/client`; `new AppClient(fetcher).send(call, input)` is what `sendCall` was. A facade is named by the module the scan writes, by `facade('post')` or by `facadeOf(Post)`: a hook handed the class itself, or a bare address, from JavaScript no longer answers.
- `useFormFor`, `useQuery`, `useCommand`, `useCurrentUser` and `configureFougere` change nothing.
