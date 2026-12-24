import { entity, primary, text } from '@fougere/schema';

export default class AltAuthor extends entity({ id: primary(), nickname: text() }) {}
