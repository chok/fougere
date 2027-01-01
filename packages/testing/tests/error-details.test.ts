/** What a caller reads of the fields an operation refused, at each door. */
import { join } from 'node:path';
import { afterAll, describe, expect, it } from 'vitest';
import '@fougere/adapter-graphql';
import '@fougere/adapter-rest';
import { createLocalRunner, Invocation, validationErrorsOf } from '@fougere/core';
import { testApp } from '../src/index.js';
import { answered, called } from './web.js';

const app = await testApp({
  root: join(import.meta.dirname, 'fixtures'),
  fronds: ['press'],
});
afterAll(() => app.dispose());

const input = { title: 'no', body: 'x', status: 'draft', views: 1 };
const errors = [{ path: ['title'], message: expect.any(String) }];

describe('a refused input names its fields under details.errors', () => {
  it('over REST', async () => {
    expect(
      await answered(app, 'POST', '/api/press/articles', { body: input }),
    ).toMatchObject({
      status: 422,
      body: { code: 'VALIDATION_FAILED', details: { errors } },
    });
  });

  it('for a page', async () => {
    expect((await called(app, 'article.create', { input })).body).toMatchObject({
      error: { data: { code: 'VALIDATION_FAILED', details: { errors } } },
    });
  });

  it('for the code that calls it', async () => {
    const refused = await createLocalRunner(app)(
      { address: 'article', op: 'create' },
      { ...Invocation.empty, input },
    ).catch((error: unknown) => error);

    expect(validationErrorsOf(refused)).toEqual(errors);
  });
});
