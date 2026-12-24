import { entity, json, list, oneOf, primary, text } from '@fougere/schema';

class Line extends entity({ label: text(), state: oneOf('out', 'back') }) {}

export default class Loan extends entity({
  id: primary(),
  place: oneOf('home', 'library'),
  line: json(Line),
  colors: list(oneOf('red', 'blue')),
}) {}
