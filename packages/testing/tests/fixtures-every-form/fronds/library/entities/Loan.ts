import { entity, primary, text } from '@fougere/schema';

export default class Loan extends entity({ id: primary(), bookId: text() }) {}
