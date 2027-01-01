import { afterEach, describe, expect, it, vi } from 'vitest';
import { Findings, Logger, type Diagnostic } from '../src/index.js';

const warning: Diagnostic = {
  severity: 'warning',
  code: 'port-unbound',
  subject: 'ports.Payment',
  message: 'No class extends Payment.',
};
const blocking: Diagnostic = {
  severity: 'blocking',
  code: 'source-missing',
  message: 'No source holds it.',
};

afterEach(() => vi.restoreAllMocks());

describe('Findings', () => {
  it('says a warning once, under its code, and lets the boot go on', () => {
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => {});
    const findings = new Findings(new Logger('boot'));
    findings.push(warning);
    findings.settle();
    findings.settle();

    expect(warn).toHaveBeenCalledOnce();
    expect(warn.mock.calls[0]!.join(' ')).toContain(
      '[port-unbound] ports.Payment: No class extends Payment.',
    );
  });

  it('stops the boot on what is blocking, after the warnings are said', () => {
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => {});
    const findings = new Findings(new Logger('boot'));
    findings.push(blocking, warning);

    expect(findings.isBlocking()).toBe(true);
    expect(() => findings.settle()).toThrow('[source-missing]');
    expect(warn).toHaveBeenCalledOnce();
  });
});
