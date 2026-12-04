import { defineFougere } from '@fougere/core';

export default defineFougere({
  processes: {
    shelf: { url: 'http://127.0.0.1:4700', fronds: ['pricing', 'catalog'] },
  },
});
