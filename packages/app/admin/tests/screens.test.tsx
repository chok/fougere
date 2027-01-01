/** @vitest-environment jsdom */
import {
  cleanup,
  configure,
  fireEvent,
  render,
  screen,
  waitFor,
  within,
} from '@testing-library/react';
import { afterAll, afterEach, beforeAll, describe, expect, it } from 'vitest';
import { FougereAdmin } from '../src/react.js';
import { Instant } from '../src/screen/FieldValue.js';
import { shop } from './shop.js';

configure({ asyncUtilTimeout: 60_000 });

let running: Awaited<ReturnType<typeof shop>>;
beforeAll(async () => {
  running = await shop();
}, 30_000);
afterAll(() => running.app.dispose());
afterEach(cleanup);

const open = (path: string) => {
  window.location.hash = `#${path}`;
  render(<FougereAdmin title="Fern & Co" fetcher={running.fetcher} />);
};

describe('the screens of a shop', () => {
  it('open on what the app holds, by frond', async () => {
    open('/');

    expect(await screen.findByText('37')).toBeTruthy();
    expect(screen.getAllByText('Support').length).toBeGreaterThan(0);
  });

  it('name a customer where the row holds a key', async () => {
    open('/order');

    expect(await screen.findAllByRole('link', { name: 'Alice Martin' })).not.toHaveLength(
      0,
    );
    expect(screen.getAllByRole('button', { name: 'Import today' })).toHaveLength(1);
  });

  it('run an action from the page of a row, and say what refused it', async () => {
    open('/order/order-09/show');
    fireEvent.click(await screen.findByRole('button', { name: 'Refund' }));
    const dialog = await screen.findByRole('dialog');
    fireEvent.change(within(dialog).getByLabelText(/Amount/), {
      target: { value: '5000' },
    });
    fireEvent.change(within(dialog).getByLabelText(/Reason/), {
      target: { value: 'Late' },
    });
    fireEvent.click(within(dialog).getByRole('button', { name: 'Refund' }));

    expect(
      await within(dialog).findByText('No more than 157.5 can be paid back.'),
    ).toBeTruthy();
  });

  it('keep what an action answers on the screen', async () => {
    open('/order');
    fireEvent.click(await screen.findByRole('button', { name: 'Import today' }));
    const dialog = await screen.findByRole('dialog');
    fireEvent.click(within(dialog).getByRole('button', { name: 'Import today' }));

    expect(await within(dialog).findByText('12')).toBeTruthy();
  });

  it('list the orders of a customer under them', async () => {
    open('/customer/customer-2/show');

    await waitFor(() => expect(screen.getByText('CMD-0026')).toBeTruthy());
  });
  it('ask before deleting a group, and say what refused it', async () => {
    open('/customer');
    await screen.findByText('Alice Martin');
    fireEvent.click(screen.getAllByRole('checkbox')[0]!);
    fireEvent.click(await screen.findByRole('button', { name: /Delete/ }));
    const dialog = await screen.findByRole('dialog');
    expect(
      await running.app.storageFor('customer')!.findById('customer-1'),
    ).toMatchObject({ name: 'Alice Martin' });
    fireEvent.click(within(dialog).getByRole('button', { name: 'Confirm' }));

    expect(await screen.findByText(/^0 deleted, \d+ refused\./)).toBeTruthy();
    expect(screen.getByText('Alice Martin')).toBeTruthy();
  });
  it('say that a value kept from every answer is there, where it would be replaced', async () => {
    open('/ticket/T-1');
    expect(
      await screen.findByText(
        'For the team. Its value is not shown. What you write here replaces it.',
      ),
    ).toBeTruthy();
    cleanup();

    open('/ticket/create');
    expect(await screen.findByText('For the team.')).toBeTruthy();
  });
  it('set each frond apart, in the menu and on the home page', async () => {
    open('/');
    const [menu, home] = await screen.findAllByRole('region', { name: 'Shop' });

    expect(within(menu!).getByText('Orders')).toBeTruthy();
    expect(within(menu!).queryByText('Requests')).toBeNull();
    expect(within(home!).getByText('Coupons')).toBeTruthy();
    cleanup();

    open('/order');
    expect(await screen.findByText('Shop / Orders')).toBeTruthy();
  });

  it('recall the row an action is about', async () => {
    open('/order/order-10/show');
    fireEvent.click(await screen.findByRole('button', { name: 'Refund' }));
    const dialog = await screen.findByRole('dialog');

    expect(within(dialog).getByText('CMD-0010')).toBeTruthy();
    expect(within(dialog).getByText('Paid')).toBeTruthy();
    expect(within(dialog).getByText('175.00')).toBeTruthy();
  });

  it('add a line from its order, and go back to it', async () => {
    open('/order/order-11/show');
    fireEvent.click(await screen.findByRole('link', { name: 'Add: Order line' }));
    fireEvent.change(await screen.findByLabelText(/Quantity/), {
      target: { value: '3' },
    });
    await waitFor(() =>
      expect((screen.getByLabelText(/Order/) as HTMLInputElement).value).toBe('CMD-0011'),
    );
    fireEvent.click(screen.getByRole('button', { name: 'Save' }));

    expect(await screen.findByRole('heading', { name: 'CMD-0011' })).toBeTruthy();
    expect(await screen.findByRole('cell', { name: '3' })).toBeTruthy();
  });

  it('write a day as a day, and an hour without its seconds', () => {
    const { container } = render(
      <>
        <Instant value="2026-12-30T00:00:00.000Z" />|
        <Instant value={new Date(2026, 11, 23, 20, 5, 9)} />|<Instant value={null} />
      </>,
    );

    expect(container.textContent).toMatch(/^12\/30\/2026\|12\/23\/26, 8:05.PM\|—$/);
  });
});
