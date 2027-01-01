import {
  Boundaries,
  Boundary,
  date,
  entity,
  Field,
  InputValidator,
  json,
  list,
  optional,
  primary,
  readOnly,
  text,
  Visibility,
  writeOnly,
} from '../src/index.js';
import { describe, it, expect } from 'vitest';

/** Cents on the wire, euros in the code — both describes below read this one alias. */
Boundaries.decoders.register('fromCents', (v) => ({
  value: typeof v === 'number' ? v / 100 : v,
}));
Boundaries.encoders.register('toCents', (v) =>
  typeof v === 'number' ? Math.round(v * 100) : v,
);
Boundaries.aliases.register('moneyCents', {
  in: { decode: 'fromCents' },
  out: { encode: 'toCents' },
});

class Event extends entity({
  id: primary(),
  name: text({ min: 1 }),
  startsAt: date(),
}) {}

describe('boundary · date default (derived from shape)', () => {
  it('validate() decodes an ISO string into a Date', () => {
    const result = Event.validate({
      id: 'e1',
      name: 'Launch',
      startsAt: '2026-05-31T10:00:00.000Z',
    });
    expect(result.success).toBe(true);
    if (result.success) expect(result.data.startsAt).toBeInstanceOf(Date);
  });

  it('from() decodes too — the returned value matches its declared Date type (#3)', () => {
    const out = Event.from({
      id: 'e1',
      name: 'Launch',
      startsAt: '2026-05-31T10:00:00.000Z',
    });
    expect(out.startsAt).toBeInstanceOf(Date);
  });

  it('from() keeps the raw value when the decoder refuses — it projects, it does not validator', () => {
    const out = Event.from({ id: 'e1', name: 'Launch', startsAt: 'not a date' });
    expect(out.startsAt).toBe('not a date');
  });

  it('encode (egress) turns a Date back into an ISO string', () => {
    const field = Event.getFields().startsAt;
    const wire = new Boundary(field).encode(new Date('2026-05-31T10:00:00.000Z'));
    expect(wire).toBe('2026-05-31T10:00:00.000Z');
  });

  it('the derived default survives the nullable union — optional(date()) still decodes', () => {
    class Task extends entity({ id: primary(), dueAt: optional(date()) }) {}
    const result = Task.validate({ id: 't1', dueAt: '2026-05-31T10:00:00.000Z' });
    expect(result.success).toBe(true);
    if (result.success) expect(result.data.dueAt).toBeInstanceOf(Date);
    // and a legal null skips decode instead of being rejected by the decoder
    const asNull = Task.validate({ id: 't1', dueAt: null });
    expect(asNull.success).toBe(true);
    if (asNull.success) expect(asNull.data.dueAt).toBeNull();
  });

  it('a readOnly date is still read back as a Date — closed refuses a caller, it converts nothing less', () => {
    class Post extends entity({
      id: primary(),
      publishedAt: readOnly(optional(date())),
    }) {}
    const row = new Visibility(Post.getFields()).decode({
      id: 'p1',
      publishedAt: '2026-05-31T10:00:00.000Z',
    });
    expect(row.publishedAt).toBeInstanceOf(Date);
  });
});

describe('boundary · non-date kinds are identity', () => {
  it('a string field decodes to itself', () => {
    const field = Event.getFields().name;
    expect(new Boundary(field).decode('hi')).toEqual({ value: 'hi' });
  });
});

describe('boundary · override slot', () => {
  it('a registered alias overrides the shape-derived default', () => {
    const price = new Field<number>({
      shape: { type: 'number' },
      boundary: 'moneyCents',
    });
    const { decode, encode } = new Boundary(price);
    expect(decode(1099)).toEqual({ value: 10.99 });
    expect(encode(10.99)).toBe(1099);
  });

  it('directional form allows asymmetry — an absent direction is identity', () => {
    const f = new Field<number>({
      shape: { type: 'number' },
      boundary: { in: { decode: 'fromCents' } },
    });
    expect(new Boundary(f).decode(500)).toEqual({ value: 5 });
    expect(new Boundary(f).encode(5)).toBe(5); // no out rule → identity
  });

  it('an unknown alias throws at resolve time', () => {
    const f = new Field<number>({ shape: { type: 'number' }, boundary: 'nope' });
    expect(() => new Boundary(f)).toThrow(/Unknown boundary alias/);
  });

  // The two spellings of one axis must fail the same way. The direct form used to
  // fall back to identity: the value arrived unconverted while the card said it had
  // been converted, and nothing said a word.
  it('an unregistered NAMED codec throws too, in both directions', () => {
    const inbound = new Field<number>({
      shape: { type: 'number' },
      boundary: { in: { decode: 'celsius' } },
    });
    expect(() => new Boundary(inbound)).toThrow(/Unknown boundary decoder 'celsius'/);

    const outbound = new Field<number>({
      shape: { type: 'number' },
      boundary: { out: { encode: 'celsius' } },
    });
    expect(() => new Boundary(outbound)).toThrow(/Unknown boundary encoder 'celsius'/);
  });
});

describe("boundary · 'closed' permissions (readOnly / writeOnly)", () => {
  it("readOnly() closes in — present in an input is 'Read-only', absent is never 'Required'", () => {
    const fields = { views: readOnly(text()), title: text() };
    const present = new InputValidator(fields).validate({ views: '9', title: 'x' });
    expect(present.success).toBe(false);
    if (!present.success)
      expect(present.errors[0]).toEqual({ path: ['views'], message: 'Read-only' });
    // absent: the server owns it — no Required error despite no create rule
    expect(new InputValidator(fields).validate({ title: 'x' }).success).toBe(true);
    // rejected in patch mode too
    expect(
      new InputValidator(fields, { patch: true }).validate({ views: '9' }).success,
    ).toBe(false);
  });

  it('writeOnly() closes out — accepted at ingress, omitted at egress', () => {
    const fields = { password: writeOnly(text({ min: 8 })), name: text() };
    const v = new InputValidator(fields).validate({ password: 'hunter22', name: 'Ada' });
    expect(v.success).toBe(true);
    if (v.success) expect(v.data.password).toBe('hunter22'); // ingress open, shape validated
    const wire = new Visibility(fields).encode({ password: 'hunter22', name: 'Ada' });
    expect('password' in wire).toBe(false);
    expect(wire.name).toBe('Ada');
  });

  it('closing one direction keeps the derived conversion of the other (writeOnly date)', () => {
    const f = writeOnly(date());
    expect(new Boundary(f).out === 'closed').toBe(true);
    expect(new Boundary(f).decode('2026-05-31T10:00:00.000Z')).toEqual({
      value: new Date('2026-05-31T10:00:00.000Z'),
    });
  });
});

describe('boundary · survives every field transform', () => {
  const money = () =>
    new Field<number>({ shape: { type: 'number' }, boundary: 'moneyCents' });

  it('optional() keeps the boundary', () => {
    expect(new Boundary(optional(money())).decode(1099)).toEqual({ value: 10.99 });
  });

  it('primary(field) keeps the boundary AND the description', () => {
    const f = primary(
      new Field<string>({
        shape: { type: 'string', description: 'id' },
        boundary: 'moneyCents',
      }),
    );
    expect(new Boundary(f).decode(1099)).toEqual({ value: 10.99 });
    expect(f.shape?.description).toBe('id');
  });

  it('partial() keeps the boundary', () => {
    class M extends entity({ price: money() }) {}
    expect(new Boundary(M.partial().getFields().price).decode(1099)).toEqual({
      value: 10.99,
    });
  });

  /**
   * Two facades decode: the client one on what arrives, `StorageGuard` on what a handler
   * writes. The value the second sees has been through the first, so a decoder that does
   * not answer its own output stores something nobody asked for.
   */
  it('answers a value it already produced — the shipped decoder is idempotent', () => {
    const once = Boundaries.decoders.resolve('isoDate')('2026-09-05T00:00:00.000Z');
    expect(once).toEqual({ value: new Date('2026-09-05T00:00:00.000Z') });
    expect(
      Boundaries.decoders.resolve('isoDate')((once as { value: unknown }).value),
    ).toEqual(once);
  });
});

describe('boundary · a nested date is rebuilt by the shape that holds it', () => {
  class Member extends entity({ id: primary(), since: date() }) {}
  class Club extends entity({
    id: primary(),
    owner: json(Member),
    members: list(json(Member)),
  }) {}

  const iso = '2026-05-31T10:00:00.000Z';

  it('json(Member) decodes its date-time property into a Date', () => {
    const out = Club.from({ id: 'c1', owner: { id: 'm1', since: iso }, members: [] });
    expect((out.owner as { since: unknown }).since).toEqual(new Date(iso));
  });

  it('list(json(Member)) decodes each item', () => {
    const out = Club.from({
      id: 'c1',
      owner: { id: 'm1', since: iso },
      members: [{ id: 'm2', since: iso }, null],
    });
    expect(out.members).toEqual([{ id: 'm2', since: new Date(iso) }, null]);
  });

  it('answers a value it already produced, and judges it as it would travel', () => {
    const once = Club.from({ id: 'c1', owner: { id: 'm1', since: iso }, members: [] });
    expect(Club.from(once)).toEqual(once);
    expect(Club.validate(once)).toEqual({ success: true, data: once });
  });

  it('encodes back to the ISO string, and says where a refusal sits', () => {
    const boundary = new Boundary(Club.getFields().members);
    expect(boundary.encode([{ id: 'm2', since: new Date(iso) }])).toEqual([
      { id: 'm2', since: iso },
    ]);
    expect(boundary.decode([{ id: 'm2', since: 'nope' }])).toEqual({
      message: 'Invalid date',
      path: ['0', 'since'],
    });
  });
});

describe('boundary · writeOnly inside json(Entity)', () => {
  class Account extends entity({ name: text(), secret: writeOnly(text()) }) {}
  class Box extends entity({
    account: json(Account),
    former: optional(json(Account)),
    others: list(json(Account)),
  }) {}
  class Crate extends entity({ box: json(Box) }) {}

  const account = { name: 'n', secret: 's' };
  const visible = { name: 'n' };
  const row = { account, former: account, others: [account, account] };

  it('leaves a row without the field, in a nested, optional or listed entity', () => {
    expect(new Visibility(Box.getFields()).encode(row)).toEqual({
      account: visible,
      former: visible,
      others: [visible, visible],
    });
  });

  it('holds at any depth', () => {
    expect(new Visibility(Crate.getFields()).encode({ box: row })).toEqual({
      box: { account: visible, former: visible, others: [visible, visible] },
    });
  });

  it('stays in what is written: judging a row keeps the field and still requires it', () => {
    const accepted = Box.validate({ account, others: [] });
    expect(accepted.success && accepted.data.account).toEqual(account);
    expect(Box.validate({ account: visible, others: [] }).success).toBe(false);
  });

  it('states it in the shape, where a card carries it', () => {
    const { properties } = json(Account).shape as { properties: Record<string, object> };
    expect(properties.secret).toMatchObject({ writeOnly: true });
    expect(properties.name).not.toHaveProperty('writeOnly');
  });
});

describe('boundary · what an entity inside another says is heard', () => {
  Boundaries.decoders.register('nestedFromCents', (v) => ({
    value: typeof v === 'number' ? v / 100 : v,
  }));
  Boundaries.encoders.register('nestedToCents', (v) =>
    typeof v === 'number' ? Math.round(v * 100) : v,
  );
  Boundaries.aliases.register('nestedCents', {
    in: { decode: 'nestedFromCents' },
    out: { encode: 'nestedToCents' },
  });

  class Line extends entity({
    price: new Field<number>({ shape: { type: 'number' }, boundary: 'nestedCents' }),
    cost: readOnly(optional(text())),
  }) {}
  class Order extends entity({ lines: list(json(Line)) }) {}

  it('converts by the codec of the field, both ways', () => {
    const order = Order.validate({ lines: [{ price: 1099 }] });
    expect(order).toEqual({ success: true, data: { lines: [{ price: 10.99 }] } });
    expect(
      new Visibility(Order.getFields()).encode({ lines: [{ price: 10.99 }] }),
    ).toEqual({ lines: [{ price: 1099 }] });
  });

  it('refuses a null where a caller may write nothing', () => {
    expect(Order.validate({ lines: [{ price: 1, cost: null }] })).toEqual({
      success: false,
      errors: [{ path: ['lines', '0', 'cost'], message: 'Read-only' }],
    });
  });

  it('reads the items of a list, and nothing else the array carries', () => {
    const lines = Object.assign([{ price: 10.99 }], { hasMore: false });
    expect(new Visibility(Order.getFields()).encode({ lines })).toEqual({
      lines: [{ price: 1099 }],
    });
    expect(
      Order.validate({ lines: Object.assign([{ price: 1099 }], { hasMore: false }) })
        .success,
    ).toBe(true);
  });
});

describe('what a person fills', () => {
  it('has the key when nobody makes it, and not when it is made', () => {
    expect(
      Object.keys(new Visibility({ slug: primary(text()), title: text() }).input),
    ).toEqual(['slug', 'title']);
    expect(Object.keys(new Visibility({ id: primary(), title: text() }).input)).toEqual([
      'title',
    ]);
  });
});
