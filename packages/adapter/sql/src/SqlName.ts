import { lowerFirst, pluralOf } from '@fougere/schema';

/** What an entity and its fields are called in a database. */
export class SqlName {
  /** Ex: `authorId` → `author_id`. */
  static column(field: string): string {
    return field.replace(/[A-Z]/g, (letter) => `_${letter.toLowerCase()}`);
  }

  /** Ex: `orderItem` → `order_items`. */
  static table(entity: string): string {
    return SqlName.column(pluralOf(lowerFirst(entity)));
  }
}
