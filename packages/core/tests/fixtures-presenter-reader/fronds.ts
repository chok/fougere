import { Collect, Present, frond, type FrondDescriptor } from '../../src/index.js';
import { op } from '../contract.js';
import CurrentUserCollector from './fronds/listes/services/CurrentUserCollector.js';
import List from './fronds/listes/entities/List.js';
import User from './fronds/listes/entities/User.js';
import ListHandler from './fronds/listes/handlers/ListHandler.js';
import ListPresenter from './fronds/listes/services/ListPresenter.js';

const listes = frond('listes', {
  entities: [List, User],
  collectors: [{ ctor: CurrentUserCollector, extends: [Collect, User] }],
  presenters: [{ ctor: ListPresenter, extends: [Present, List] }],
  handlers: [
    {
      ctor: ListHandler,
      deps: ['Repository<List>'],
      operations: { list: op({ output: List, cardinality: 'many' }) },
    },
  ],
});

/** What a computed field takes after the rows is what the scan reads off its signature; `frond()` takes none, so the descriptor carries it. */
export default [
  {
    ...listes,
    presenters: listes.presenters.map((presenter) => ({
      ...presenter,
      fieldMeta: [
        {
          name: 'canEdit',
          output: 'boolean',
          params: { user: { type: User, optional: true } },
        },
        { name: 'tags', output: ['string'] },
      ],
    })),
  },
] satisfies FrondDescriptor[];
