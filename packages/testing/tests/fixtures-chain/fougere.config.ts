import { defineFougere } from '@fougere/core';

export default defineFougere({
  processes: {
    prices: { url: 'http://127.0.0.1:4701', fronds: ['pricing'] },
    shelf: { url: 'http://127.0.0.1:4702', fronds: ['catalog'] },
  },
});
