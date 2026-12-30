import type { Edge } from './Edge.js';

export class Node<N, L> {
  readonly edgesFrom: Edge<N, L>[] = [];
  readonly edgesTo: Edge<N, L>[] = [];

  targets(): N[] {
    return this.edgesFrom.map((edge) => edge.to);
  }

  sources(): N[] {
    return this.edgesTo.map((edge) => edge.from);
  }

  pointsTo(name: N, label: L): boolean {
    return this.edgesFrom.some((edge) => edge.to === name && edge.label === label);
  }
}
