import { defineFrond } from '@fougere/core/node';
import type {} from '@fougere/oclif/positional';

export default defineFrond({
  operations: {
    'explain.execute': { terminal: { positional: ['operation'] } },
  },
});
