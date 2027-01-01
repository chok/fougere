import pc from 'picocolors';
import type {
  ExplainedBinding,
  ExplainListing,
  ExplainResult,
} from '../../src/explain/Explained.js';
import { Command, type Typed } from '../../src/command/Command.js';

/** `fougere explain`: what the project serves, or how one operation is served. */
export default class ExplainCommand extends Command {
  static override readonly example: string = 'fougere explain post.publish';

  static override readonly hidden = ['names'];

  async run(typed: Typed): Promise<void> {
    if (typed.names || !typed.operation) return this.list(typed);

    const result = await this.ask<ExplainResult>('explain', typed);
    if (typed.json === true) return this.ui.json(result);

    this.ui.section(ExplainCommand.describe(result), result.operation);
  }

  /** One operation, a line for each thing there is to say of it. */
  static describe(result: ExplainResult): string {
    const { handler, output, exposure, reach, parameters, collectors } = result;
    const facts: [string, string | null][] = [
      ['Handler', `${handler.class}.${handler.method}`],
      ['Address', `${handler.address}.${handler.method}`],
      ['Kind', result.kind],
      ['Input', result.input],
      [
        'Output',
        output && `${output.type}${output.cardinality ? ` (${output.cardinality})` : ''}`,
      ],
      ['Purpose', result.description],
      ['Surfaces', exposure.surfaces.join(', ')],
      ['Adapters', exposure.adapters.join(', ')],
      [
        'Placement',
        `${result.frond} / ${result.placement}${result.remote ? ` (${result.remote})` : ''}`,
      ],
      ['Reach', reach.fronds.length === 0 ? null : ExplainCommand.describeReach(reach)],
      ['Source', handler.file],
    ];

    return [
      ...facts.flatMap(([label, fact]) =>
        fact ? [`  ${pc.dim(`${label}:`.padEnd(10))} ${fact}`] : [],
      ),
      ...ExplainCommand.listUnder(
        'Parameters',
        parameters.map(
          ({ name, optional, type, binding }) =>
            `${name}${optional ? '?' : ''}: ${type ?? 'unknown'} ${pc.dim('→')} ${ExplainCommand.describeBinding(binding)}`,
        ),
      ),
      ...ExplainCommand.listUnder(
        'Collectors',
        collectors.map(
          ({ typeName, class: collector }) => `${typeName} ${pc.dim('→')} ${collector}`,
        ),
      ),
    ].join('\n');
  }

  /** Every operation, frond by frond, its columns aligned over the whole project. */
  static describeListing({ fronds, operations, protocols }: ExplainListing): string {
    const rows = operations.map(({ address, kind, answers }) => [
      address,
      kind,
      ...protocols.map((protocol) => answers[protocol] ?? '—'),
    ]);
    const widthOf = (column: number): number =>
      Math.max(...rows.map((row) => row[column]!.length));
    const lines = rows.map(
      (row) =>
        `  ${row
          .map((cell, column) => cell.padEnd(widthOf(column)))
          .join('  ')
          .trimEnd()}`,
    );

    return fronds
      .map(({ name, remote }) =>
        [
          `${pc.bold(name)} ${pc.dim('→')} ${remote ? `remote ${pc.dim(remote)}` : 'local'}`,
          ...lines.filter((_, index) => operations[index]!.frond === name),
        ].join('\n'),
      )
      .join('\n\n');
  }

  private async list(typed: Typed): Promise<void> {
    const listing = await this.ask<ExplainListing>('explain', typed, 'list');
    if (typed.names) {
      const names =
        typed.names === 'fronds'
          ? listing.fronds.map(({ name }) => name)
          : listing.operations.map(({ address }) => address);
      if (names.length > 0) this.ui.line([...new Set(names)].join('\n'));

      return;
    }
    if (typed.json === true) return this.ui.json(listing);

    this.ui.section(ExplainCommand.describeListing(listing), 'What this project serves');
  }

  private static listUnder(title: string, lines: readonly string[]): string[] {
    return lines.length === 0
      ? []
      : ['', `  ${pc.bold(title)}`, ...lines.map((line) => `    ${line}`)];
  }

  private static describeReach({ fronds, hops }: ExplainResult['reach']): string {
    const names = fronds.map(({ frond, placement }) =>
      placement === 'remote' ? pc.yellow(frond) : pc.cyan(frond),
    );

    return `${names.join(', ')} ${pc.dim(`— ${hops} hop(s)`)}`;
  }

  private static describeBinding(binding: ExplainedBinding | null): string {
    if (!binding) return 'unbound';
    switch (binding.kind) {
      case 'collector':
        return `collector:${binding.typeName}`;
      case 'event':
        return `event:${binding.eventName}`;
      case 'param': {
        const type = binding.shape?.type;

        return `param:${binding.name}${typeof type === 'string' && type !== 'string' ? ` (${type})` : ''}`;
      }
      default:
        return binding.kind;
    }
  }
}
