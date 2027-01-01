/** The document a check sends to GraphQL, written from the types the schema publishes. */
import { afterAll, describe, expect, it } from 'vitest';
import { join } from 'node:path';
import { rootFieldOf, schemaOf } from '@fougere/adapter-graphql';
import type { SchemaView } from '@fougere/schema';
import { testApp } from '../src/index.js';
import { GraphQLDocument } from '../src/door/GraphQLDocument.js';
import Author from './fixtures-checked/fronds/library/entities/Author.js';
import Loan from './fixtures-checked/fronds/library/entities/Loan.js';
import Visit from './fixtures-checked/fronds/library/entities/Visit.js';

const app = await testApp({ root: join(import.meta.dirname, 'fixtures-checked') });
afterAll(() => app.dispose());

const documentOf = (entity: SchemaView, address: string, op: string) =>
  GraphQLDocument.forField(
    schemaOf(app) as never,
    rootFieldOf(app, { address, op })!,
    entity,
  )!;

describe('a GraphQL document', () => {
  it('asks the entity its operation answers, whatever another is called', () => {
    expect(documentOf(Author, 'author', 'list').text()).toBe(
      'query { authors { items { id name } } }',
    );
  });

  it('asks the fields of an object, and writes a choice as its enum does', () => {
    const sent = {
      input: {
        place: 'home',
        line: { label: 'Atlas "II"', state: 'out' },
        colors: ['red'],
      },
    };

    expect(documentOf(Loan, 'loan', 'create').text(sent)).toBe(
      'mutation { createLoan(input: {place: home, line: {label: "Atlas \\"II\\"", state: "out"}, colors: ["red"]}) { colors id line { label state } place } }',
    );
  });

  it('asks nothing of an operation that answers nothing', () => {
    expect(documentOf(Visit, 'visit', 'create').text({ input: { reason: null } })).toBe(
      'mutation { createVisit(input: {reason: null}) }',
    );
  });

  it('is asked under the root field the schema gives an operation, none where it is not served', () => {
    expect(rootFieldOf(app, { address: 'author', op: 'list' })).toBe('authors');
    expect(rootFieldOf(app, { address: 'author', op: 'publish' })).toBeUndefined();
    expect(rootFieldOf(app, { address: 'nobody', op: 'list' })).toBeUndefined();
  });

  it('is none for a root field the schema does not have', () => {
    expect(
      GraphQLDocument.forField(schemaOf(app) as never, 'nothing', Author),
    ).toBeUndefined();
  });
});
