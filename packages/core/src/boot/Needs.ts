import { Role } from '@fougere/schema';
import type { Frond } from '../descriptor/Frond.js';
import type { Fronds } from '../descriptor/Fronds.js';
import type { Reason } from '../Reason.js';
import { Key } from '../wire/Key.js';
import type { CreateAppOptions } from './CreateAppOptions.js';

/** What a declaration asks of a process beyond the classes of its frond. */
export type Need =
  | 'relation'
  | 'transaction'
  | 'collector'
  | 'presenter'
  | 'value'
  | 'event'
  | 'state';

/** What the fronds and the options of an app ask for, each with who asks: a module left out would otherwise be silent. */
export class Needs {
  private readonly because = new Map<Need, string>();

  constructor(fronds: Fronds, options: CreateAppOptions) {
    for (const frond of fronds.filter((one) => !one.isRemote()))
      this.read(frond, options);
    this.note(
      'state',
      Object.keys(options.state ?? {}).map((name) => `state.${name} is declared`),
    );
  }

  /** What no module of the list keeps. */
  missingFrom(providedNeeds: ReadonlySet<Need>): Reason[] {
    return [...this.because]
      .filter(([need]) => !providedNeeds.has(need))
      .map(([need, because]) => ({
        code: 'need-unkept',
        subject: need,
        message: `${because}, and no module of this app keeps it. Add the one that does.`,
      }));
  }

  private read(frond: Frond, { values }: CreateAppOptions): void {
    const fields = frond.entities.flatMap(({ entityClass }) =>
      Object.entries(entityClass.getFields()).map(([field, declared]) => ({
        at: `${entityClass.name}.${field}`,
        role: new Role(declared),
      })),
    );
    const events = [
      ...frond.announcedEvents(),
      ...frond.awaitedEvents(),
      ...frond.heardEvents(),
    ];

    this.note(
      'relation',
      fields
        .filter(
          ({ role }) => role.relation?.kind === 'one' || role.relation?.kind === 'many',
        )
        .map(({ at }) => `${at} names another entity`),
    );
    this.note(
      'transaction',
      frond.classes
        .filter(({ deps }) => deps.some((key) => new Key(key).transacted()))
        .map(({ ctor }) => `${ctor.name} asks for a Transaction`),
    );
    this.note(
      'collector',
      frond.collectors.map(({ ctor }) => `${ctor.name} finds a parameter`),
    );
    this.note(
      'presenter',
      frond.presenters.map(({ ctor }) => `${ctor.name} computes fields`),
    );
    this.note(
      'value',
      frond.entities
        .filter(({ name }) => values?.sourceOf(name) !== undefined)
        .map(({ name }) => `${name} is held as one value`),
    );
    this.note(
      'event',
      events.map((event) => `The frond '${frond.name}' announces or hears ${event}`),
    );
  }

  private note(need: Need, reasons: readonly string[]): void {
    const [first] = reasons;
    if (first !== undefined && !this.because.has(need)) this.because.set(need, first);
  }
}
