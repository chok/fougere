import { defineFougere } from '@fougere/core';

export default defineFougere({
  processes: { boxoffice: { url: 'http://localhost:4100', fronds: ['boxoffice'] } },
});
