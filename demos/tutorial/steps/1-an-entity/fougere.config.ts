import '@fougere/adapter-rest';
import { calls } from '@fougere/calls';
import { defineFougere } from '@fougere/core';
import { log } from '@fougere/log';

export default defineFougere({
  protocols: { rest: {} },
  platform: [log(), calls({ panel: 4400 })],
});
