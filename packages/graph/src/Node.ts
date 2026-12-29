import type { Edge } from './Edge.js';

export class Node<N, L> {
  readonly outgoing: Edge<N, L>[] = [];
  readonly incoming: Edge<N, L>[] = [];

  constructor(readonly position: number) {}

  targets(): N[] {
    return this.outgoing.map((edge) => edge.to);
  }

  sources(): N[] {
    return this.incoming.map((edge) => edge.from);
  }

  pointsTo(name: N, label: L): boolean {
    return this.outgoing.some((edge) => edge.to === name && edge.label === label);
  }
}
