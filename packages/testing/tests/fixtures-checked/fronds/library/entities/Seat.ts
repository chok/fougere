import { entity, primary, text } from '@fougere/schema';

export default class Seat extends entity({ id: primary(), label: text() }) {}
