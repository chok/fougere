import { Repository, frond } from '../../src/index.js';
import { op, param } from '../contract.js';
import Account from './fronds/bank/entities/Account.js';
import Ledger from './fronds/bank/entities/Ledger.js';
import AccountHandler from './fronds/bank/handlers/AccountHandler.js';
import AccountRepository from './fronds/bank/services/AccountRepository.js';
import LedgerHandler from './fronds/bank/handlers/LedgerHandler.js';

export default [
  frond('bank', {
    entities: [Account, Ledger],
    providers: [
      {
        ctor: AccountRepository,
        extends: [Repository, Account, Ledger],
        deps: ['Storage<Account>', 'Storage<Ledger>'],
      },
    ],
    handlers: [
      {
        ctor: AccountHandler,
        deps: ['AccountRepository'],
        operations: {
          withdraw: op({
            args: [param('id')],
            output: Account,
            cardinality: 'maybe',
            description: 'Take money out, and journal it.',
          }),
        },
      },
      {
        ctor: LedgerHandler,
        deps: ['Storage<Ledger>'],
        operations: { all: op({ output: Ledger, cardinality: 'page' }) },
      },
    ],
  }),
];
