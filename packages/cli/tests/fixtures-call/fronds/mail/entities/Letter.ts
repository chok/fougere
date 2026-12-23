import { entity, primary, text } from '@fougere/schema';

export default class Letter extends entity({ id: primary(), subject: text() }) {}
