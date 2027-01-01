/** What a page reads of the app: the same card wherever its fronds run. */
import { expect, it } from 'vitest';
import { entity, primary, text } from '@fougere/schema';
import {
  createApp,
  createLocalRunner,
  createPeerRunner,
  frond,
  Invocation,
  type IdentityCard,
} from '../src/index.js';

class Book extends entity({ id: primary(), title: text() }) {}
class BookHandler {
  async list(): Promise<Book[]> {
    return [];
  }
  async onRead(): Promise<void> {}
}
class DeskHandler {
  async open(): Promise<string> {
    return 'open';
  }
}

const library = frond('library', {
  entities: [Book],
  handlers: [
    {
      ctor: BookHandler,
      operations: {
        list: { params: {}, output: [Book] },
        onRead: { params: { read: { of: 'Event', args: [Book] } } },
      },
    },
  ],
});
const desk = frond('desk', {
  handlers: [{ ctor: DeskHandler, operations: { open: { params: {} } } }],
});
const storageFactory = (() => ({})) as never;
const cardOf = async (app: Awaited<ReturnType<typeof createApp>>) =>
  (
    (await createLocalRunner(app)(
      { address: 'rpc', op: 'discover' },
      Invocation.empty,
    )) as IdentityCard
  ).fronds
    .map(({ name, facades }) => [
      name,
      facades.map(
        (facade) => `${facade.name}: ${facade.ops.map((op) => op.name).join()}`,
      ),
    ])
    .sort();

it('holds a frond another process runs as it holds its own, less what an announcement calls', async () => {
  await using whole = await createApp({ fronds: [desk, library], storageFactory });
  await using far = await createApp({ fronds: [library], storageFactory });
  await using near = await createApp({
    fronds: [desk, library],
    storageFactory,
    remotes: { library: 'mem://far' },
    remoteTransport: () => createPeerRunner(far),
  });

  expect(await cardOf(near)).toEqual([
    ['desk', ['desk: open']],
    ['library', ['book: list']],
  ]);
  expect(await cardOf(near)).toEqual(await cardOf(whole));
});

it('leaves out a process that does not answer, and still says the rest', async () => {
  await using near = await createApp({
    fronds: [desk],
    remotes: { library: 'mem://far' },
    remoteTransport: () => async () => {
      throw new Error('down');
    },
  });

  expect(await cardOf(near)).toEqual([['desk', ['desk: open']]]);
});
