import { entity, optional, primary, text } from '@fougere/schema';

/** The library's reader, as the desk sees them: one table, two views. */
export default class Reader extends entity({ id: primary(), phone: optional(text()) }) {}
