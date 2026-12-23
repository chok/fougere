import { declaredTopologyOf, Topology, type DeclaredTopology } from '@fougere/core';
import { EntityGraph, type Domain, type EntityNode } from '../../../src/graph/EntityGraph.js';
import ProjectScan from '../services/ProjectScan.js';

export interface GraphResult {
  /** How many fronds the scan found. */
  totalFronds: number;
  /** Where the fronds run and which reaches which — the same picture, one altitude up. */
  declared: DeclaredTopology;
  nodes: Record<string, EntityNode>;
  clusters: Domain[];
  totalEntities: number;
  totalRefs: number;
}

export default class GraphHandler {
  constructor(private projectScan: ProjectScan) {}

  /** Report how a workspace's fronds and entities reference each other. */
  async execute(input: { root?: string; minEntities?: number }): Promise<GraphResult> {
    const { fronds, config } = await this.projectScan.at(input.root);
    const graph = new EntityGraph(fronds);
    const { nodes } = graph;

    return {
      totalFronds: fronds.length,
      declared: declaredTopologyOf({ fronds, remotes: Topology.of(config).addresses() }),
      nodes: Object.fromEntries(nodes),
      clusters: graph.domains(),
      totalEntities: nodes.size,
      totalRefs: [...nodes.values()].reduce((sum, n) => sum + n.refs.length, 0),
    };
  }
}
