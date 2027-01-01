import { describe, expect, it } from 'vitest';
import { BootError, FougereError, PublicError } from '../src/index.js';

const twice = {
  code: 'port-implemented-twice',
  subject: 'Payment',
  message: 'Two classes answer it.',
  filePath: 'services/Stripe.ts',
};
const missing = {
  code: 'source-missing',
  message: 'No source holds it.\nAdd it to one.',
};

describe('BootError', () => {
  it('holds every reason as it was given, and reads as their list', () => {
    const error = new BootError([twice, missing]);

    expect(error.reasons).toEqual([twice, missing]);
    expect(error.message).toBe(
      [
        'Fougere cannot start: 2 reasons.',
        '',
        '  [port-implemented-twice] Payment',
        '    Two classes answer it.',
        '    services/Stripe.ts',
        '',
        '  [source-missing]',
        '    No source holds it.',
        '    Add it to one.',
      ].join('\n'),
    );
  });

  it('is what the developer reads, never a caller', () => {
    const error = new BootError(twice);

    expect(error).toBeInstanceOf(FougereError);
    expect(error).not.toBeInstanceOf(PublicError);
  });

  it('shows where to look instead of a stack, and keeps the failure under it', () => {
    const cause = new Error('EACCES');
    const error = new BootError({ ...missing, cause });

    expect(error.stack).not.toContain('boot-error.test.ts');
    expect(error.cause).toBe(cause);
  });

  it('stops on what is blocking, and lets a warning through', () => {
    const warning = { ...twice, severity: 'warning' as const };

    expect(() => BootError.refuse([warning])).not.toThrow();
    expect(() => BootError.refuse([warning, { ...twice, severity: 'blocking' }])).toThrow(
      '1 reason.',
    );
  });
});
