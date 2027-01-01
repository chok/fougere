import { Page } from './Page.js';

new Page(new EventSource('./events'), async () =>
  (await fetch('./shape.json')).json(),
).start();
