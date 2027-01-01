/** A deletion asks the processes whose rows may name the one that goes, and no other: one that is down stops nothing else. */
import { entity, primary, ref, text } from '@fougere/schema';
import { describe, expect, it } from 'vitest';
import {
  createApp,
  createPeerRunner,
  frond,
  RPC_ADDRESS,
  type Transport,
} from '../src/index.js';
import { sharedMemory } from './memory.js';

class Note extends entity({ id: primary(), body: text() }) {}
class User extends entity({ id: primary(), name: text() }) {}
class Post extends entity({ id: primary(), authorId: ref(User) }) {}

const people = () => frond('people', { entities: [Note, User] });
const blog = () => frond('blog', { entities: [Post] });
const mail = () => frond('mail', {});

/** `people` here, `blog` and `mail` elsewhere — the code of all three in this project, or of its own alone. */
async function boot(carried: ReturnType<typeof frond>[]) {
  const storageFactory = sharedMemory();
  const peers: Record<string, Transport> = {
    'mem://blog': createPeerRunner(
      await createApp({ fronds: [blog(), people()], storageFactory }),
    ),
    'mem://mail': createPeerRunner(await createApp({ fronds: [mail()] })),
  };
  const asked: string[] = [];
  const down = new Set<string>();
  const app = await createApp({
    fronds: carried,
    storageFactory,
    remotes: { blog: 'mem://blog', mail: 'mem://mail' },
    remoteTransport: (url) => async (call, invocation) => {
      if (call.address === RPC_ADDRESS) asked.push(`${url.slice(6)} ${call.op}`);
      if (down.has(url)) throw new Error(`${url} is down`);

      return peers[url]!(call, invocation);
    },
  });
  const [notes, users, posts] = ['note', 'user', 'post'].map((name) =>
    storageFactory({ note: Note, user: User, post: Post }[name]!, name),
  );
  await notes!.create({ id: 'n', body: 'x' });
  await users!.create({ id: 'ada', name: 'Ada' });
  await users!.create({ id: 'bob', name: 'Bob' });
  await posts!.create({ id: 'p', authorId: 'ada' });

  return {
    asked,
    down,
    remove: (name: string, id: string) => app.storageFor(name)!.delete(id),
  };
}

describe('a deletion, when every frond is in this project', () => {
  it('asks nobody about a row nothing names, so a process that is down does not stop it', async () => {
    const { asked, down, remove } = await boot([people(), blog(), mail()]);
    down.add('mem://blog').add('mem://mail');

    await expect(remove('note', 'n')).resolves.toBe(true);
    expect(asked).toEqual([]);
  });

  it('asks the one whose rows may name it, and that one alone', async () => {
    const { asked, remove } = await boot([people(), blog(), mail()]);

    await expect(remove('user', 'ada')).rejects.toThrow(
      /1 post row\(s\) still point to this one/,
    );
    await expect(remove('user', 'bob')).resolves.toBe(true);
    expect(new Set(asked.map((one) => one.split(' ')[0]))).toEqual(new Set(['blog']));
  });

  it('is refused while the process that may name it does not answer', async () => {
    const { down, remove } = await boot([people(), blog(), mail()]);
    down.add('mem://blog');

    await expect(remove('user', 'bob')).rejects.toThrow('mem://blog is down');
  });
});

describe('a deletion, when the other fronds are in another repository', () => {
  it('asks each process once whether it names the entity, then only the one that does', async () => {
    const { asked, remove } = await boot([people()]);
    await expect(remove('user', 'ada')).rejects.toThrow(/still point to this one/);
    expect(asked.filter((one) => one.endsWith('dependents')).sort()).toEqual([
      'blog dependents',
      'mail dependents',
    ]);

    asked.length = 0;
    await expect(remove('user', 'bob')).resolves.toBe(true);
    expect(
      asked.some((one) => one.startsWith('mail') || one.endsWith('dependents')),
    ).toBe(false);
  });

  it('asks again when the first question met no answer', async () => {
    const { down, remove } = await boot([people()]);
    down.add('mem://mail');
    await expect(remove('note', 'n')).rejects.toThrow('mem://mail is down');
    down.clear();

    await expect(remove('note', 'n')).resolves.toBe(true);
  });
});
