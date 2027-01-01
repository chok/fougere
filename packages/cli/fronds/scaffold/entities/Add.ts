import { entity, oneOf, optional, text } from '@fougere/schema';

/** `fougere add <frond|app> <name>` — one more piece in a project that exists. */
export default class Add extends entity({
  kind: oneOf('frond', 'app', { description: 'What to add' }),
  name: text({
    min: 1,
    description: 'Its name; an app is called by its host, next or nuxt:web',
  }),
  entity: optional(text({ description: 'What the frond holds, Invoice for one' })),
}) {}
