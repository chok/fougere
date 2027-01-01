import { describe, expect, it } from 'vitest';
import { created, entity, json, list, primary, text } from '@fougere/schema';
import { EntityForm } from '../src/form/EntityForm.js';

class Line extends entity({ id: primary(), label: text(), at: created() }) {}
class Order extends entity({ id: primary(), title: text(), lines: list(json(Line)) }) {}

describe('a form opened on a row that holds entities', () => {
  it('sends them back as a caller may, and is not refused for what the server wrote', () => {
    const form = new EntityForm(Order);
    const values = form.opening({
      id: 'o1',
      title: 'a',
      lines: [{ id: 'l1', label: 'b', at: new Date(0) }],
    });

    expect(form.payload(values)).toEqual({
      title: 'a',
      lines: [{ id: 'l1', label: 'b' }],
    });
    expect(form.validate(values)).toEqual({});
  });
});
