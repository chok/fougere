import { entity, immutable, primary, text, unique } from '@fougere/schema';

export default class Badge extends entity({
  id: primary(),
  code: unique(text()),
  series: immutable(text()),
}) {}
