import type { Edge } from './Edge.js';

export class Node<N, L> {
  readonly outgoing: Edge<N, L>[] = [];
  readonly incoming: Edge<N, L>[] = [];

  constructor(readonly position: number) {}
}
