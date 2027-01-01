/** A call from the server: what it names, and what comes back. */
import { describe, expect, it } from 'vitest';
import { created, entity, primary, text } from '@fougere/schema';
import { Crud, crud, frond, type FacadeName } from '@fougere/core';
import {
  configureFougere,
  invokeOn,
  useFougereApp,
  type CallTarget,
  type Invoke,
} from '../src/index.js';

class Note extends entity({ id: primary(), title: text(), createdAt: created() }) {}
class NoteHandler extends Crud<Note> {}

const note: FacadeName<NoteHandler, 'note'> = { address: 'note' };
const invoke: Invoke = async (
  target: CallTarget,
  op?: string | object,
  input?: object,
): Promise<never> => invokeOn<never>(await useFougereApp(), target, op, input);

describe('a call from the server', () => {
  it('names a facade, a class or an address, and a date comes back a `Date`', async () => {
    configureFougere({
      config: {},
      fronds: [frond('notes', { entities: [Note], handlers: [crud(NoteHandler, Note)] })],
    });
    await invoke(Note, 'create', { input: { title: 'Hi' } });
    const { items } = await invoke(note, 'list', { query: { where: { title: 'Hi' } } });

    expect(items[0]!.createdAt.getFullYear()).toBeGreaterThan(2000);
    expect(await invoke(Note, 'list')).toEqual(
      await invoke({ address: 'note', op: 'list' }),
    );
  });

  it('is refused by the compiler when the facade has no such operation', () => {
    // @ts-expect-error — no operation of that name
    const unknown = () => invoke(note, 'publsh');

    expect(unknown).toBeTypeOf('function');
  });

  it('is refused by the app when an address has no such operation', async () => {
    await expect(invoke({ address: 'note', op: 'publsh' })).rejects.toMatchObject({
      code: 'NOT_FOUND',
    });
  });
});
