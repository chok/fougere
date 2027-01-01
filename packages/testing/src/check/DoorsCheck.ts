import { describe, it, expect } from 'vitest';
import type { App } from '@fougere/core';
import type { SchemaView } from '@fougere/schema';
import type { CallDoor } from '../door/CallDoor.js';
import type { DoorInput } from '../door/DoorInput.js';
import { EnvelopeDoor } from '../door/EnvelopeDoor.js';
import { GraphQLDoor } from '../door/GraphQLDoor.js';
import { LocalDoor } from '../door/LocalDoor.js';
import { RestDoor } from '../door/RestDoor.js';
import { Sample } from '../sample/Sample.js';
import { EntityAddress } from '../door/EntityAddress.js';
import type { DoorOptions } from './CheckOptions.js';
import { CreatedRows, type Skippable } from './CreatedRows.js';

/** One entity, every door the app opens, the same answers — for the operations its address serves. */
export class DoorsCheck {
  private readonly address: EntityAddress;

  private readonly rows: CreatedRows;

  private readonly doors: readonly CallDoor[];

  constructor(
    app: App,
    private readonly entity: SchemaView,
    options: DoorOptions = {},
  ) {
    this.address = new EntityAddress(app, entity, options.surface);
    this.rows = new CreatedRows(this.address, options);
    const { rest, graphql } = app.protocols;
    this.doors = DoorsCheck.every(this.address).filter(
      ({ name }) => (name !== 'rest' || rest) && (name !== 'graphql' || graphql),
    );
  }

  /** Every door there is, open or not; the first is the one the others are compared to. */
  static every(address: EntityAddress): readonly CallDoor[] {
    return [
      new LocalDoor(address),
      new EnvelopeDoor(address),
      new RestDoor(address),
      new GraphQLDoor(address),
    ];
  }

  static wire(this: void, value: unknown): unknown {
    return JSON.parse(JSON.stringify(value ?? null));
  }

  register(): void {
    if (!this.address.serves('create') || this.doors.length < 2) return;

    describe(`${this.entity.name} — the facades agree`, () => {
      it('on create, over what the caller sent', (context) => this.create(context));
      if (this.address.serves('list')) it('on list', (context) => this.list(context));
      if (this.address.serves('findById'))
        it('on findById', (context) => this.findById(context));
      if (this.address.serves('update'))
        it('on update, over what the caller sent', (context) => this.update(context));
      if (this.address.serves('delete'))
        it('on delete', (context) => this.delete(context));
      it('on a refusal', () => this.refusal());
    });
  }

  private async create(context: Skippable): Promise<void> {
    const sent = this.doors.map(() => this.rows.body());
    const answers = await this.rows.orSkip(context, () =>
      this.ask('create', (nth) => ({ input: sent[nth] })),
    );

    this.agree(answers.map((answer, nth) => this.written(answer, sent[nth]!)));
  }

  private async list(context: Skippable): Promise<void> {
    await this.rows.create(context);
    const answers = (await this.ask('list')).map((answer) =>
      DoorsCheck.wire(DoorsCheck.rowsOf(answer)),
    );
    if ((answers[0] as unknown[]).length === 0)
      context.skip(
        `${this.address.name}.list answers none of the rows ${this.address.name}.create made`,
      );

    this.agree(answers);
  }

  private async findById(context: Skippable): Promise<void> {
    const id = this.address.keyOf(await this.rows.row(context));

    this.agree((await this.ask('findById', () => ({ id }))).map(DoorsCheck.wire));
  }

  private async update(context: Skippable): Promise<void> {
    const ids = await this.oneRowEach(context);
    const sent = this.doors.map(() => Sample.changeable(this.entity, this.rows.body()));
    const answers = await this.ask('update', (nth) => ({
      id: ids[nth],
      input: sent[nth],
    }));

    this.agree(answers.map((answer, nth) => this.written(answer, sent[nth]!)));
  }

  private async delete(context: Skippable): Promise<void> {
    const ids = await this.oneRowEach(context);
    const answers = await this.ask('delete', (nth) => ({ id: ids[nth] }));

    this.agree(answers.map((answer) => DoorsCheck.wire(answer ?? true)));
  }

  private async refusal(): Promise<void> {
    const input = { ...this.rows.body(), __unknown__: 'x' };
    const refused = await Promise.all(
      this.doors.map((door) =>
        door.call('create', { input }).then(
          () => false,
          () => true,
        ),
      ),
    );

    expect(refused[0], 'local accepted a body outside the contract').toBe(true);
    this.agree(refused);
  }

  private ask(
    operation: string,
    sent: (nth: number) => DoorInput = () => ({}),
  ): Promise<unknown[]> {
    return Promise.all(this.doors.map((door, nth) => door.call(operation, sent(nth))));
  }

  private async oneRowEach(context: Skippable): Promise<string[]> {
    return (await Promise.all(this.doors.map(() => this.rows.row(context)))).map((row) =>
      this.address.keyOf(row),
    );
  }

  private agree([local, ...others]: readonly unknown[]): void {
    for (const [index, other] of others.entries())
      expect(other, `${this.doors[index + 1]!.name} ≠ local`).toEqual(local);
  }

  /** What an answer says of the fields that were sent; one no two rows share is compared to what its own door was sent. */
  private written(answer: unknown, sent: Record<string, unknown>): unknown {
    if (typeof answer !== 'object' || answer === null) return DoorsCheck.wire(answer);
    const row = DoorsCheck.wire(answer) as Record<string, unknown>;

    return Object.fromEntries(
      Object.entries(sent).map(([name, value]) => [
        name,
        this.rows.distinct.has(name) &&
        JSON.stringify(row[name]) === JSON.stringify(value)
          ? 'as sent'
          : row[name],
      ]),
    );
  }

  private static rowsOf(answer: unknown): unknown {
    return typeof answer === 'object' && answer !== null && 'items' in answer
      ? answer.items
      : answer;
  }
}
