import { entity, number, text } from '@fougere/schema';
import { describe, expect, it } from 'vitest';
import { Invocation } from '../src/wire/Invocation.js';
import { InputView } from '../src/dispatch/InputView.js';

class Product extends entity({ name: text(), price: number({ min: 0 }) }) {}

describe('InputView', () => {
  it('returns a decoded invocation for a valid input', () => {
    const invocation = Invocation.from({ input: { name: 'Fern', price: 12 } });

    const validated = new InputView(Product).judge(invocation);

    expect(validated).not.toBe(invocation);
    expect(validated.input).toEqual({ name: 'Fern', price: 12 });
    expect(validated.params).toBe(invocation.params);
  });

  it('returns the original invocation when no input schema applies', () => {
    const invocation = Invocation.from({ input: { anything: true } });

    expect(new InputView(undefined).judge(invocation)).toBe(invocation);
  });

  it('returns a typed refusal', () => {
    const invocation = Invocation.from({ input: { name: 'Fern', price: -1 } });

    expect(() => new InputView(Product).judge(invocation)).toThrow(
      expect.objectContaining({
        code: 'VALIDATION_FAILED',
      }),
    );
  });
});
