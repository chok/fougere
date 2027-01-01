/**
 * `Present<Order>`: each method is a computed field, handed the page and answering one value per row.
 *
 * Documented: [presenters](https://fougere.dev/docs/data/computed-field).
 */
export abstract class Present<T> {
  declare private readonly presented?: T;
}
Object.defineProperty(Present.prototype, Symbol.for('fougere.present'), { value: true });
