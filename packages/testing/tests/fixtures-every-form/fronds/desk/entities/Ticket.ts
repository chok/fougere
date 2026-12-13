import { entity, primary, text } from '@fougere/schema';

export default class Ticket extends entity({ id: primary(), subject: text() }) {}
