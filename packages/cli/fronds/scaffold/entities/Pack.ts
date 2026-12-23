import { entity, text } from '@fougere/schema';

export default class Pack extends entity({
  frond: text({ description: 'Frond name to build (e.g. blog)' }),
}) {}
