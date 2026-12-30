import { CycleSearch } from './CycleSearch.js';
import type { Edge } from './Edge.js';
import { Node } from './Node.js';
import { TopologicalSort } from './TopologicalSort.js';

/** What `order()` answers: `blocked` holds the nodes of a cycle, and those that wait for them. */
export interface Ordering<N> {
  ordered: N[];
  blocked: N[];
}

/**
 * Nodes, and arrows with a name between them.
 * Ex: `graph.connect('comment', 'post', 'postId')`.
 */
export class Graph<N = string, L = string> {
  readonly #nodes = new Map<N, Node<N, L>>();

  has(name: N): boolean {
    return this.#nodes.has(name);
  }

  add(name: N): this {
    if (!this.has(name)) this.#nodes.set(name, new Node());

    return this;
  }

  connect(from: N, to: N, label: L): this {
    this.add(from).add(to);

    const source = this.get(from);
    const target = this.get(to);
    if (source.pointsTo(to, label)) return this;

    const edge = { from, to, label };
    source.edgesFrom.push(edge);
    target.edgesTo.push(edge);

    return this;
  }

  get nodes(): N[] {
    return [...this.#nodes.keys()];
  }

  edgesFrom(name: N): readonly Edge<N, L>[] {
    return this.#nodes.get(name)?.edgesFrom ?? [];
  }

  edgesTo(name: N): readonly Edge<N, L>[] {
    return this.#nodes.get(name)?.edgesTo ?? [];
  }

  /**
   * Ex: `comment → post → user` gives `['user', 'post', 'comment']`.
   */
  order(): Ordering<N> {
    return new TopologicalSort(this.#nodes).run();
  }

  /**
   * The paths that come back to where they started.
   * Ex: `user → team → user` gives `[['user', 'team', 'user']]`.
   */
  cycles(): N[][] {
    return new CycleSearch(this.#nodes).run();
  }

  /**
   * Splits the nodes into groups that no arrow joins.
   * Ex: `comment → post` and `tag` alone give `[['comment', 'post'], ['tag']]`.
   */
  components(): N[][] {
    const grouped = new Set<N>();
    const groups: N[][] = [];

    for (const name of this.nodes) {
      if (grouped.has(name)) continue;

      const group = this.walk(name, (node) => [...node.targets(), ...node.sources()]);
      for (const member of group) grouped.add(member);
      groups.push(group);
    }

    return groups;
  }

  /** Ex: `comment → post → user`, from `comment`, gives `['post', 'user']`. */
  deepTargets(name: N): N[] {
    return this.walk(name, (node) => node.targets()).slice(1);
  }

  /** Ex: `comment → post → user`, to `user`, gives `['post', 'comment']`. */
  deepSources(name: N): N[] {
    return this.walk(name, (node) => node.sources()).slice(1);
  }

  private get(name: N): Node<N, L> {
    const node = this.#nodes.get(name);

    if (!node) throw new Error(`'${String(name)}' is not in the graph.`);

    return node;
  }

  private walk(start: N, neighbours: (node: Node<N, L>) => readonly N[]): N[] {
    if (!this.has(start)) return [];

    const reached = new Set([start]);
    for (const name of reached) {
      for (const neighbour of neighbours(this.get(name))) reached.add(neighbour);
    }

    return [...reached];
  }
}
