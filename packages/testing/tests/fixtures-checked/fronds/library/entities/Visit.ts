import { entity, primary, text } from '@fougere/schema';

export default class Visit extends entity({ id: primary(), reason: text() }) {}
