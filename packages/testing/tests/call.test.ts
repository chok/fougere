import { describe, expect, it } from 'vitest';
import { join } from 'node:path';
import { ErrorCode } from '@fougere/core';
import { testApp } from '../src/index.js';

const root = join(import.meta.dirname, 'fixtures-served');

describe('an operation called by its name', () => {
  it('answers through the facade a caller meets', async () => {
    await using app = await testApp({ root });
    const { id } = await app.call('post.create', { input: { title: 'Hello', body: 'First', authorId: 'alice' } }) as { id: string };

    expect(await app.call('post.publish', { params: { id } })).toMatchObject({ id, status: 'published' });
  });

  it('refuses as the facade does', async () => {
    await using app = await testApp({ root });

    await expect(app.call('post.find', { params: { id: 'absent' } })).rejects.toMatchObject({ code: ErrorCode.NOT_FOUND });
    await expect(app.call('post.create', { input: { title: '' } })).rejects.toMatchObject({ code: ErrorCode.VALIDATION_FAILED });
  });

  it('says how to write a name that names no operation', async () => {
    await using app = await testApp({ root });

    expect(() => app.call('post')).toThrow(/write it 'address.op'/);
  });
});
