import { entity, primary, text } from '@fougere/schema';

export default class Reader extends entity({ id: primary(), email: text() }) {}
