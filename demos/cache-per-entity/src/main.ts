import { bootApp } from '@fougere/defaults';
import { createLocalRunner, Invocation } from '@fougere/core';

const app = await bootApp(new URL('..', import.meta.url).pathname);
const run = createLocalRunner(app);
const shop = (op: string, call: Parameters<typeof Invocation.from>[0] = {}) =>
  run({ address: 'shop', op }, Invocation.from(call));

const product = (await shop('addProduct', { input: { label: 'Fern', cents: 1250 } })) as {
  id: string;
};
const customer = (await shop('addCustomer', { input: { email: 'ada@example.com' } })) as {
  id: string;
};

console.log('\n  one class, Cache<T>, asked for twice\n');
for (let read = 1; read <= 3; read++)
  console.log(
    `  read ${read}  `,
    await shop('findProduct', { params: { id: product.id } }),
  );
for (let read = 1; read <= 2; read++)
  console.log(
    `  read ${read}  `,
    await shop('findCustomer', { params: { id: customer.id } }),
  );

console.log('\n  answered by each cache, without its repository\n');
console.log('  ', await shop('countServed'));
await app.dispose();
