/** What the screens are read off: a real app and its card, never a card written for the test. */
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { AdminDataProvider } from '../src/provider/AdminDataProvider.js';
import type { AdminModel } from '../src/resource/AdminModel.js';
import { shop } from './shop.js';

let running: Awaited<ReturnType<typeof shop>>;
let model: AdminModel;
beforeAll(async () => {
  running = await shop();
  model = await running.model({
    order: {
      fields: { note: { hidden: true }, total: { label: 'Amount' } },
      operations: { refund: { confirm: 'Sure?' } },
    },
  });
}, 30_000);
afterAll(() => running.app.dispose());

const page = {
  pagination: { page: 1, perPage: 10 },
  sort: { field: 'id', order: 'ASC' as const },
  filter: {},
};
const provider = () => new AdminDataProvider(running.client, model).functions();

describe('a resource', () => {
  it('shows the name first, and neither the key nor a text too long for a cell', () => {
    const order = model.find('order');

    expect(order.list.title?.name).toBe('reference');
    expect(order.list.main.map(({ name }) => name)).toEqual([
      'reference',
      'customerId',
      'status',
      'total',
      'deliverAt',
      'createdAt',
    ]);
    expect(order.list.all.find(({ name }) => name === 'customerId')).toMatchObject({
      label: 'Customer',
      to: 'customer',
    });
  });

  it('is searched by its name and filtered by what holds a few values', () => {
    expect(
      model.find('order').filters.map(({ kind, name }) => `${kind} ${name}`),
    ).toEqual(['search reference', 'reference customerId', 'select status']);
  });

  it('keeps apart what is done to a row and what is about none', () => {
    const { rowActions, pageActions } = model.find('order');

    expect(rowActions.map(({ name, rowParameter }) => [name, rowParameter])).toEqual([
      ['ship', 'order'],
      ['refund', 'id'],
    ]);
    expect(pageActions.map(({ name }) => name)).toEqual(['importToday']);
    expect(rowActions[0]!.fields).toEqual([
      expect.objectContaining({ name: 'carrier', control: 'select', required: true }),
    ]);
  });

  it('says what the project says otherwise', () => {
    const order = model.find('order');

    expect(order.list.all.map(({ name }) => name)).not.toContain('note');
    expect(order.list.all.find(({ name }) => name === 'total')!.label).toBe('Amount');
    expect(order.rowActions[1]!.confirm).toBe('Sure?');
  });

  it('asks a form for what the operation takes, when its list answers less', () => {
    const coupon = model.find('coupon');

    expect(coupon.list.all.map(({ name }) => name)).toEqual(['id', 'code']);
    expect(coupon.createForm!.fields.map(({ name }) => name)).toEqual([
      'code',
      'percent',
    ]);
  });

  it('is called by its plural, or by what the project says', async () => {
    expect([model.find('order').plural, model.find('order').label]).toEqual([
      'Orders',
      'Order',
    ]);
    expect(
      (await running.model({ order: { label: 'Sales' } })).find('order').plural,
    ).toBe('Sales');
  });

  it('reads the newest first where its rows say when they were created', () => {
    expect(model.find('order').list.order()).toEqual({
      field: 'createdAt',
      order: 'DESC',
    });
    expect(model.find('ticket').list.order()).toEqual({ field: 'id', order: 'DESC' });
  });

  it('tells a row by whose it is, where it stands and how much', () => {
    expect(model.find('order').page.headline.map(({ name }) => name)).toEqual([
      'customerId',
      'status',
      'total',
    ]);
  });

  it('leaves out of the menu the rows nothing names, which are read under another', async () => {
    const namesOf = ({ byFrond }: { byFrond: () => [string, { name: string }[]][] }) =>
      byFrond().flatMap(([, resources]) => resources.map(({ name }) => name));
    const shown = await running.model({ orderLine: { hidden: false } });

    expect(
      model.relatedTo(model.find('order')).map(({ resource }) => resource.name),
    ).toEqual(['orderLine']);
    expect(namesOf({ byFrond: () => model.byFrond() })).not.toContain('orderLine');
    expect(namesOf({ byFrond: () => shown.byFrond() })).toContain('orderLine');
  });

  it('finds the lists that name it', () => {
    expect(
      model
        .relatedTo(model.find('customer'))
        .map(({ resource, target }) => `${resource.name}.${target}`),
    ).toEqual(['order.customerId']);
  });

  it('leaves out an address that holds no rows', () => {
    expect(model.resources.map(({ name }) => name).sort()).toEqual([
      'coupon',
      'customer',
      'order',
      'orderLine',
      'ticket',
    ]);
  });
});

describe('what React Admin asks', () => {
  it('orders and reads by a key of another name', async () => {
    const { data, total } = await provider().getList('ticket', page);

    expect(total).toBe(3);
    expect(data[0]).toMatchObject({ id: 'T-1', code: 'T-1' });
    expect((await provider().getOne('ticket', { id: 'T-2' })).data.subject).toBe(
      'Wrong size',
    );
  });

  it('searches, filters and says whether another page follows', async () => {
    const found = await provider().getList('order', {
      ...page,
      filter: { reference: { contains: '000' }, status: 'paid' },
    });
    const first = await provider().getList('order', page);

    expect(found.data.map(({ reference }) => reference)).toEqual([
      'CMD-0002',
      'CMD-0003',
      'CMD-0006',
      'CMD-0007',
    ]);
    expect(first.pageInfo).toEqual({ hasNextPage: true, hasPreviousPage: false });
  });

  it('cuts a list that takes no option', async () => {
    for (const code of ['A', 'B', 'C'])
      await provider().create('coupon', { data: { code, percent: '10' } });

    const { data, total } = await provider().getList('coupon', {
      pagination: { page: 2, perPage: 2 },
      sort: { field: 'code', order: 'ASC' },
      filter: {},
    });
    expect([data.map(({ code }) => code), total]).toEqual([['C'], 3]);
  });

  it('gives the rows it may read when one is missing', async () => {
    expect(
      (await provider().getMany('customer', { ids: ['customer-1', 'gone'] })).data.map(
        ({ name }) => name,
      ),
    ).toEqual(['Alice Martin']);
  });

  it('saves a date as the browser types it', async () => {
    const values = model.find('order').createForm!.payload({
      reference: 'DATE-1',
      customerId: 'customer-1',
      total: 5,
      deliverAt: '2026-12-24T09:30',
    });
    const { data } = await provider().create('order', { data: values });

    expect(new Date(data.deliverAt as string)).toEqual(new Date(2026, 11, 24, 9, 30));
  });

  it('deletes what it may of a group, and says how many were refused and why', async () => {
    const { data } = await provider().create('customer', {
      data: { name: 'Nobody', email: 'nobody@example.com' },
    });
    const ids = [String(data.id), 'customer-1'];

    await expect(provider().deleteMany('customer', { ids })).rejects.toThrow(
      /^1 deleted, 1 refused\. 5 order row/,
    );
    expect(
      (await provider().getMany('customer', { ids })).data.map(({ id }) => id),
    ).toEqual(['customer-1']);
  });

  it('sends a list as a list, and an emptied field so the app refuses it', async () => {
    const { data } = await provider().create('order', {
      data: {
        reference: 'NEW-1',
        customerId: 'customer-1',
        total: 5,
        tags: ['web', 'gift'],
      },
    });
    expect(data).toMatchObject({ tags: ['web', 'gift'], status: 'pending' });

    await expect(
      provider().update('order', {
        id: data.id,
        data: { ...data, reference: null },
        previousData: data,
      }),
    ).rejects.toMatchObject({
      status: 400,
      body: { errors: { reference: expect.any(String) } },
    });
  });
});

describe('an action', () => {
  const run = (address: string, name: string, values: object, row?: string) => {
    const { rowActions, pageActions } = model.find(address);

    return [...rowActions, ...pageActions]
      .find((action) => action.name === name)!
      .run(running.client, values as Record<string, unknown>, row);
  };

  it('hands the row to the parameter that names it, and the rest where each goes', async () => {
    expect(await run('order', 'ship', { carrier: 'post' }, 'order-05')).toMatchObject({
      status: 'shipped',
      note: 'By post',
    });
    expect(
      await run('order', 'refund', { amount: '10', reason: 'Broken' }, 'order-06'),
    ).toMatchObject({ status: 'refunded' });
    expect(await run('order', 'importToday', {})).toBe(12);
  });

  it('says why it was refused', async () => {
    await expect(
      run('order', 'refund', { amount: 9999, reason: 'x' }, 'order-07'),
    ).rejects.toThrow('No more than 122.5 can be paid back.');
  });
});
