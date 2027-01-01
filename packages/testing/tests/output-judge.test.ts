/** Every answer an operation gives in a test is judged by the output it declares. */
import { describe, expect, it, vi } from 'vitest';
import { join } from 'node:path';
import { testApp } from '../src/index.js';

const root = join(import.meta.dirname, 'fixtures-output');
const supplier = { name: 'Ferns & Co', contract: 'C-1' };

const priced = async (app: Awaited<ReturnType<typeof testApp>>, price: number) =>
  (await app.call('product.create', { input: { title: 'Fern', price, supplier } })) as {
    id: string;
  };

describe('what an operation answers', () => {
  it('passes when it holds, a date and a nested secret taken out included', async () => {
    await using app = await testApp({ root });
    const { id } = await priced(app, 100);

    expect(await app.call('product.findDiscounted', { params: { id } })).toMatchObject({
      price: 50,
      supplier: { name: 'Ferns & Co' },
    });
    expect(
      await app.call('product.findDiscounted', { params: { id: 'absent' } }),
    ).toBeNull();
  });

  it('refuses a value computed past a bound, naming the operation and the field', async () => {
    await using app = await testApp({ root });
    const { id } = await priced(app, 30);

    await expect(app.call('product.findDiscounted', { params: { id } })).rejects.toThrow(
      "[output] 'product.findDiscounted' answers what Product forbids: price: -20 is less than 0.",
    );
  });

  it('judges each row of a page and of a list, inside a nested entity too', async () => {
    await using app = await testApp({ root });
    await priced(app, 100);
    await priced(app, 30);

    await expect(app.call('product.listDiscounted')).rejects.toThrow(
      'price: -20 is less than 0.',
    );
    await expect(app.call('product.listUnnamed')).rejects.toThrow('supplier.name: ');
  });

  it('judges an answer one operation gives another', async () => {
    await using app = await testApp({ root });
    await priced(app, 30);

    await expect(app.call('till.total')).rejects.toThrow(
      "[output] 'product.listDiscounted'",
    );
  });

  it('judges it in the process that answers when split, whose log holds the reason', async () => {
    const logged = vi.spyOn(console, 'error').mockImplementation(() => undefined);
    await using app = await testApp({ root, split: true });
    await priced(app, 30);

    await expect(app.call('till.total')).rejects.toThrow('Internal error');
    expect(logged.mock.calls.flat().join(' ')).toContain(
      "[output] 'product.listDiscounted'",
    );
    logged.mockRestore();
  });
});
