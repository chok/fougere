import { Repository, frond } from '../../src/index.js';
import { op, param } from '../contract.js';
import Account from './fronds/bank/entities/Account.js';
import Ledger from './fronds/bank/entities/Ledger.js';
import AccountHandler from './fronds/bank/handlers/AccountHandler.js';
import AccountRepository from './fronds/bank/services/AccountRepository.js';
import LedgerRepository from './fronds/bank/services/LedgerRepository.js';

export default [
  frond('bank', {
    entities: [Account, Ledger],
    providers: [
      {
        ctor: AccountRepository,
        extends: [Repository, Account, Ledger],
        deps: ['Storage<Account>', 'Storage<Ledger>'],
      },
      {
        ctor: LedgerRepository,
        extends: [Repository, Ledger, Account],
        deps: ['Storage<Ledger>', 'Storage<Account>'],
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
    ],
  }),
];
