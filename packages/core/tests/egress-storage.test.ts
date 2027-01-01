/**
 * Storage as a way out of the domain — the validator runs there like it runs anywhere else.
 *
 * Measured 2026-07-25, before this: `status: 'n-importe-quoi'` on a
 * `oneOf('draft','published')` was stored and read back unchanged. The database catches
 * nullability and column types, never a closed set or a format.
 *
 * The other half of the way out — projecting per receiver — has no work to do here:
 * storage is the receiver that sees everything.
 */
import { describe, it, expect, vi } from 'vitest';
import {
  entity,
  primary,
  text,
  oneOf,
  email,
  number,
  optional,
  readOnly,
} from '@fougere/schema';
import { StorageGuard } from '../src/dispatch/StorageGuard.js';
import { FougereError } from '@fougere/error';

class Contact extends entity({
  id: primary(),
  name: text({ min: 1 }),
  status: oneOf('draft', 'published'),
  reachAt: optional(email()),
  score: optional(number()),
  ownerId: readOnly(text()),
}) {}

function spyStorage() {
  const storage = {
    create: vi.fn(async (input: Record<string, unknown>) => input),
    update: vi.fn(async (_id: unknown, input: Record<string, unknown>) => input),
    findById: vi.fn(async () => ({ id: 'c1' })),
    output: vi.fn(function (this: unknown) {
      return Object.create(this as object);
    }),
  };

  return storage;
}

const validated = () => {
  const storage = spyStorage();

  return {
    storage,
    guarded: new StorageGuard(Contact.getFields(), 'contact').guard(storage),
  };
};

const ok = { id: 'c1', name: 'Ada', status: 'draft', ownerId: 'u1' };

describe('what the shape refuses never reaches storage', () => {
  it('refuses a value outside a closed set', async () => {
    const { storage, guarded } = validated();

    await expect(guarded.create({ ...ok, status: 'n-importe-quoi' })).rejects.toThrow(
      FougereError,
    );
    expect(storage.create).not.toHaveBeenCalled();
  });

  it('refuses a malformed email and a non-number', async () => {
    const { guarded } = validated();

    await expect(guarded.create({ ...ok, reachAt: 'pas-un-email' })).rejects.toThrow(
      /reachAt/,
    );
    await expect(guarded.create({ ...ok, score: 'texte' })).rejects.toThrow(/score/);
  });

  it('is our bug, not the caller’s — so it is an internal error', async () => {
    const { guarded } = validated();

    await guarded.create({ ...ok, status: 'nope' }).catch((e: FougereError) => {
      expect(e.code).toBe('INTERNAL_ERROR');
      expect(e.message).toContain('contact.create');
      expect(e.address).toBeUndefined();
    });
    expect.assertions(3);
  });

  it('lets a legal write through untouched', async () => {
    const { storage, guarded } = validated();

    await guarded.create(ok);
    expect(storage.create).toHaveBeenCalledWith(ok);
  });
});

describe('what this validator must NOT do', () => {
  it('never reads the client-only axes — a read-only field is legal here', async () => {
    const { storage, guarded } = validated();

    // The façade refuses `ownerId` from a client. The domain writes it freely.
    await guarded.create(ok);
    expect(storage.create).toHaveBeenCalled();
  });

  it('says nothing about the fields a patch does not mention', async () => {
    const { storage, guarded } = validated();

    await guarded.update('c1', { status: 'published' });
    expect(storage.update).toHaveBeenCalledWith('c1', { status: 'published' });
  });

  it('still refuses a bad value inside a patch', async () => {
    const { storage, guarded } = validated();

    await expect(guarded.update('c1', { status: 'nope' })).rejects.toThrow(FougereError);
    expect(storage.update).not.toHaveBeenCalled();
  });
});

describe('the wrapper leaves the rest of the storage alone', () => {
  it('keeps reads reachable', async () => {
    const { guarded } = validated();
    expect(
      await (guarded as never as { findById(): Promise<unknown> }).findById(),
    ).toEqual({ id: 'c1' });
  });

  it('a copy scoped afterwards still validates', async () => {
    const { guarded } = validated();
    const scoped = (guarded as never as { output(): typeof guarded }).output();

    await expect(scoped.create({ ...ok, status: 'nope' })).rejects.toThrow(FougereError);
  });
});
