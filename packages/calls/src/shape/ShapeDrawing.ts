import dagre from '@dagrejs/dagre';

export interface Point {
  x: number;
  y: number;
}

/** A box, placed by its centre. */
export interface Box extends Point {
  name: string;
  width: number;
  height: number;
}

export interface Line {
  from: string;
  to: string;
  path: string;
  label: Point;
}

/** Where each frond sits and the line between two of them: a frond stands to the right of those that call it. */
export class ShapeDrawing {
  private static readonly BOX = { width: 188, height: 56 };

  readonly boxes: Box[];

  readonly lines: Line[];

  readonly width: number;

  readonly height: number;

  constructor(fronds: readonly string[], links: readonly { from: string; to: string }[]) {
    const graph = new dagre.graphlib.Graph();
    graph.setGraph({
      rankdir: 'LR',
      nodesep: 28,
      ranksep: 116,
      marginx: 16,
      marginy: 16,
    });
    graph.setDefaultEdgeLabel(() => ({}));
    for (const name of fronds) graph.setNode(name, { ...ShapeDrawing.BOX });
    const drawn = links.filter(
      ({ from, to }) => graph.hasNode(from) && graph.hasNode(to),
    );
    for (const { from, to } of drawn) graph.setEdge(from, to);
    dagre.layout(graph);

    const { width = 0, height = 0 } = graph.graph();
    this.width = width;
    this.height = height;
    this.boxes = fronds.map((name) => ({
      name,
      ...(graph.node(name) as Omit<Box, 'name'>),
    }));
    this.lines = drawn.map(({ from, to }) => {
      const points = graph.edge(from, to).points as Point[];

      return {
        from,
        to,
        path: this.curve(points),
        label: points[Math.floor(points.length / 2)]!,
      };
    });
  }

  /** The route as one smooth stroke, through the middle of each of its segments. */
  private curve([first, ...rest]: readonly Point[]): string {
    if (!first) return '';
    const steps = rest.slice(0, -1).map((point, index) => {
      const next = rest[index + 1]!;
      const isLast = index === rest.length - 2;
      const end = isLast
        ? next
        : { x: (point.x + next.x) / 2, y: (point.y + next.y) / 2 };

      return `Q ${point.x} ${point.y} ${end.x} ${end.y}`;
    });
    const only = rest.length === 1 ? [`L ${rest[0]!.x} ${rest[0]!.y}`] : [];

    return [`M ${first.x} ${first.y}`, ...only, ...steps].join(' ');
  }
}
