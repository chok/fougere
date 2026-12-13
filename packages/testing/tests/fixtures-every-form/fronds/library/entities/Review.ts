import { entity, primary, text } from '@fougere/schema';

export default class Review extends entity({ id: primary(), body: text() }) {}
