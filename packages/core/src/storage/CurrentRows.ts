import type { SchemaView } from '@fougere/schema';
import { binding } from '../slots.js';
import { Storage } from './Storage.js';

type Gesture = (...args: unknown[]) => unknown;
type Gestures = Record<string, Gesture | undefined>;

const VIEW = Symbol('fougere.rows.view');

/** An entity's rows where they are reached NOW: bound to the transaction or the lock the code runs in, else as its source hands them. */
export class CurrentRows {
  private static readonly GESTURES = [
    ...Object.getOwnPropertyNames(Storage.prototype),
    'query',
  ].filter((name) => name !== 'constructor' && name !== 'output');

  private readonly narrowed = new WeakMap<object, Storage>();

  constructor(
    private readonly entity: string,
    private readonly schema: SchemaView,
    private readonly rows: Storage,
  ) {}

  /** The one storage that reaches them, narrowed to `view` when one is given. */
  reached(view?: SchemaView): Storage {
    const current = Object.create(this.rows) as Gestures & { [VIEW]?: SchemaView };
    if (view) current[VIEW] = view;
    const rows = this;
    for (const name of CurrentRows.GESTURES) {
      if (typeof (this.rows as unknown as Gestures)[name] !== 'function') continue;
      current[name] = function (this: { [VIEW]?: SchemaView } | undefined, ...args) {
        return (rows.now(this?.[VIEW]) as unknown as Gestures)[name]!(...args);
      };
    }
    current.output = function (this: object, narrower) {
      return Object.assign(Object.create(this) as object, { [VIEW]: narrower });
    };

    return current as unknown as Storage;
  }

  private now(view: SchemaView | undefined): Storage {
    const bound = binding.current()?.rowsOf(this.entity, this.schema);
    if (!view) return bound ?? this.rows;
    if (bound) return bound.output(view);

    const known = this.narrowed.get(view) ?? this.rows.output(view);
    this.narrowed.set(view, known);

    return known;
  }
}
