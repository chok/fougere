import { defineFougere } from '@fougere/core';

const marks = ((globalThis as { platformMarks?: string[] }).platformMarks ??= []);
const marking = (side: string) => ({
  name: `mark-${side}`,
  up: () => {
    marks.push(side);
  },
});

export default defineFougere({
  platform: [marking('app')],
  processes: {
    shelf: {
      url: 'http://127.0.0.1:4700',
      fronds: ['pricing', 'catalog'],
      platform: [marking('shelf')],
    },
  },
});
