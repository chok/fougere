import type { CheckResult } from '../../fronds/analysis/handlers/CheckHandler.js';
import type { Diagnostic } from '@fougere/core';
import { ReportCommand } from '../../src/command/ReportCommand.js';
import pc from 'picocolors';
import { relative } from 'node:path';

/** `fougere check`: what does not hold, and an exit code a CI reads. */
export default class CheckCommand extends ReportCommand<CheckResult> {
  static override readonly example: string = 'fougere check';

  private static readonly WIDTH = 76;

  protected readonly address = 'check';

  protected override isRefusal({ findings }: CheckResult): boolean {
    return findings.some(({ severity }) => severity === 'blocking');
  }

  protected show({ fronds, handlers, findings }: CheckResult): void {
    if (fronds === 0)
      return this.ui.warn('No fronds found. Run this from a Fougere project.');

    this.ui.step(`${fronds} frond(s), ${handlers} handler(s)`);
    if (findings.length === 0) return this.ui.success('Nothing to report.');

    const blocking = findings.filter(({ severity }) => severity === 'blocking').length;
    this.ui.section(
      findings.map((finding) => this.describe(finding)).join('\n\n'),
      'Findings',
    );
    this.ui.line(`\n${blocking} blocking, ${findings.length - blocking} warning(s)`);
  }

  private describe({ severity, code, subject, message, filePath }: Diagnostic): string {
    const mark = severity === 'blocking' ? pc.red('✗') : pc.yellow('⚠');
    const place = filePath && (relative(process.cwd(), filePath) || filePath);

    return [
      `  ${mark} ${pc.bold(`[${code}]`)}${subject ? ` ${subject}` : ''}`,
      ...this.wrap(message).map((line) => `    ${line}`),
      ...(place ? [`    ${pc.dim(place)}`] : []),
    ].join('\n');
  }

  private wrap(text: string): string[] {
    const lines = [''];
    for (const word of text.split(' ')) {
      const line = `${lines.at(-1)} ${word}`.trimStart();
      if (line.length > CheckCommand.WIDTH && lines.at(-1)) lines.push(word);
      else lines[lines.length - 1] = line;
    }

    return lines;
  }
}
