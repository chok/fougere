import type { Node } from './Node.js';

export class Nodes<N, L> extends Map<N, Node<N, L>> {
  override get(name: N): Node<N, L> {
    const node = super.get(name);
    if (!node) throw new Error(`'${String(name)}' is not in the graph.`);

    return node;
  }

  walk(start: N, neighbours: (node: Node<N, L>) => readonly N[]): N[] {
    if (!this.has(start)) return [];

    const reached = new Set([start]);
    for (const name of reached) {
      for (const neighbour of neighbours(this.get(name))) reached.add(neighbour);
    }

    return [...reached];
  }
}
