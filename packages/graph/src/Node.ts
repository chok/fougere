import type { Edge } from './Edge.js';

export class Node<N, L> {
  readonly outgoing: Edge<N, L>[] = [];
  readonly incoming: Edge<N, L>[] = [];

  constructor(readonly position: number) {}

  pointsTo(node: N, label: L): boolean {
    return this.outgoing.some((edge) => edge.to === node && edge.label === label);
  }
}
