import { Collect, Present, frond } from '../../src/index.js';
import { collected, event, input, op, param } from '../contract.js';
import Article from './fronds/stock/entities/Article.js';
import Restock from './fronds/stock/entities/Restock.js';
import User from './fronds/stock/entities/User.js';
import ArticleHandler from './fronds/stock/handlers/ArticleHandler.js';
import ArticlePresenter from './fronds/stock/services/ArticlePresenter.js';
import CurrentUserCollector from './fronds/stock/services/CurrentUserCollector.js';

export default frond('stock', {
  entities: [Article, User],
  collectors: [{ ctor: CurrentUserCollector, extends: [Collect, User] }],
  presenters: [{ ctor: ArticlePresenter, extends: [Present, Article] }],
  handlers: [
    {
      ctor: ArticleHandler,
      operations: {
        restock: op({
          args: [param('id'), input(), collected('user', 'user', { optional: true })],
          input: Restock,
          cardinality: 'one',
          description: 'Put stock back on the shelf, and say who did.',
        }),
        record: op({
          args: [event('restock', 'restock')],
          input: Restock,
          cardinality: 'one',
          description: 'What a restock adds up to, read off the event.',
        }),
      },
    },
  ],
  operationsOverrides: { 'article.restock': { kind: 'command' } },
});
