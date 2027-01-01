import type { GraphResult } from '../../fronds/analysis/handlers/GraphHandler.js';
import type { DeclaredTopology } from '@fougere/core';
import type { Domain, EntityNode } from '../../src/graph/EntityGraph.js';
import { ReportCommand } from '../../src/command/ReportCommand.js';
import type { Typed } from '../../src/command/Command.js';
import pc from 'picocolors';

/** `fougere graph`: where the fronds run and which reaches which, then the entities. */
export default class GraphCommand extends ReportCommand<GraphResult> {
  static override readonly example: string = 'fougere graph';

  private static readonly SPLIT_FROM = 6;

  protected readonly address = 'graph';

  protected show(
    { totalFronds, totalEntities, totalRefs, declared, nodes, clusters }: GraphResult,
    typed: Typed,
  ): void {
    if (totalFronds === 0)
      return this.ui.warn('No fronds found. Run this from a Fougere project.');

    this.ui.step(`${totalFronds} frond(s), ${totalEntities} entities, ${totalRefs} refs`);
    this.ui.section(this.describeFronds(declared), 'Fronds');
    this.ui.section(this.describeEntities(nodes), 'Entities');
    if (
      clusters.length < 2 ||
      totalEntities < Number(typed.minEntities ?? GraphCommand.SPLIT_FROM)
    )
      return;

    this.ui.section(this.describeDomains(clusters), 'Suggested domains');
    if (totalFronds === 1)
      this.ui.info(
        `${clusters.length} domains in one frond: each could be a frond of its own.`,
      );
  }

  private describeFronds(declared: DeclaredTopology): string {
    const reached = Map.groupBy(declared.edges, (edge) => edge.from);
    const placeOf = new Map(declared.fronds.map((one) => [one.frond, one.at]));
    const renderEdge = ({
      from,
      to,
      events = [],
    }: DeclaredTopology['edges'][number]): string => {
      const leaving = placeOf.get(from) === placeOf.get(to) ? '' : ', to another process';

      return `${pc.cyan(to)}${events.length > 0 ? pc.dim(` (${events.join(', ')}${leaving})`) : ''}`;
    };

    const width = Math.max(0, ...declared.fronds.map((one) => one.frond.length));

    return declared.fronds
      .map((one) => {
        const name = pc.bold(one.frond.padEnd(width));
        const where = one.placement === 'local' ? pc.dim('local ') : pc.yellow('remote');
        const at = one.at ? `  ${pc.dim(one.at)}` : '';
        const calls = reached.get(one.frond);
        const out = calls ? `  ${pc.dim('→')} ${calls.map(renderEdge).join(', ')}` : '';

        return `  ${name}  ${where}${at}${out}`;
      })
      .join('\n');
  }

  private describeEntities(nodes: Record<string, EntityNode>): string {
    return Object.entries(nodes)
      .map(([name, node]) => {
        const refs =
          node.refs.length > 0
            ? ` ${pc.dim('→')} ${node.refs.map((r) => pc.cyan(r)).join(', ')}`
            : '';
        const badge =
          node.referencedBy.length > 0
            ? pc.dim(` (${node.referencedBy.length} incoming)`)
            : '';

        return `  ${pc.bold(name)}${refs}${badge}`;
      })
      .join('\n');
  }

  private describeDomains(clusters: Domain[]): string {
    return clusters
      .map((cluster) => {
        const header = `  ${pc.green(pc.bold(cluster.name + '/'))}  ${pc.dim(`(${cluster.entities.length} entities)`)}`;
        const entities = cluster.entities.map((e) => `    ${e}`);
        const crossRefs =
          cluster.crossRefs.length > 0
            ? [
                `    ${pc.dim('cross-refs:')}`,
                ...cluster.crossRefs.map(
                  (r) =>
                    `      ${r.from} ${pc.dim('→')} ${pc.yellow(r.to)} ${pc.dim(`(${r.targetCluster})`)}`,
                ),
              ]
            : [];

        return [header, ...entities, ...crossRefs, ''].join('\n');
      })
      .join('\n');
  }
}
