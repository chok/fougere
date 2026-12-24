import { defineFrond } from '@fougere/core/node';
import type {} from '@fougere/oclif/positional';

export default defineFrond({
  operations: {
    'new.execute': { terminal: { positional: ['name'] } },
    'add.execute': { terminal: { positional: ['kind', 'name'] } },
    'completion.execute': { terminal: { positional: ['shell'] } },
    'serve.execute': { terminal: { positional: ['process'] } },
    'dev.execute': { terminal: { positional: ['process'] } },
  },
});
