import { TopologyDeclaration, type App } from '@fougere/core';
import type { FrondCrossings } from './FrondCrossings.js';
import { Separation, type SeparationReport } from './Separation.js';
import { ShapeDrawing, type Box, type Line } from './ShapeDrawing.js';

export interface ShapeFrond extends Box {
  /** Where it answers, absent when it runs in this process. */
  at?: string;
  operations: number;
  separation: SeparationReport;
}

export interface ShapeLink extends Line {
  calls: number;
  refused: number;
  /** The events one announces and the other listens to. */
  events: string[];
  /** Whether it goes over the network today. */
  isRemote: boolean;
}

export interface ShapeReport {
  width: number;
  height: number;
  fronds: ShapeFrond[];
  links: ShapeLink[];
}

/** The app as its fronds: which reaches which, by its code and by the calls counted, and what moving one would change. */
export class AppShape {
  constructor(
    private readonly app: App,
    private readonly crossings: FrondCrossings,
  ) {}

  report(): ShapeReport {
    const declared = TopologyDeclaration.read(this.app);
    const counted = this.crossings.between();
    const links = new Map(
      [...declared.edges, ...counted].map(({ from, to }) => [
        `${from} ${to}`,
        { from, to },
      ]),
    );
    const drawing = new ShapeDrawing(
      declared.fronds.map(({ frond }) => frond),
      [...links.values()],
    );

    return {
      width: drawing.width,
      height: drawing.height,
      fronds: drawing.boxes.map((box) => ({
        ...box,
        at: declared.fronds.find(({ frond }) => frond === box.name)?.at,
        operations: this.operationsOf(box.name),
        separation: new Separation(this.app, this.crossings, box.name).report(),
      })),
      links: drawing.lines.map((line) => {
        const { calls = 0, refused = 0 } =
          counted.find(({ from, to }) => from === line.from && to === line.to) ?? {};
        const events =
          declared.edges.find(({ from, to }) => from === line.from && to === line.to)
            ?.events ?? [];

        return {
          ...line,
          calls,
          refused,
          events,
          isRemote: [line.from, line.to].some(
            (frond) => this.app.remotes[frond] !== undefined,
          ),
        };
      }),
    };
  }

  private operationsOf(name: string): number {
    const handlers = this.app.fronds.find((frond) => frond.name === name)?.handlers ?? [];

    return handlers.reduce(
      (sum, { address }) => sum + (this.app.operationsFor(address)?.size ?? 0),
      0,
    );
  }
}
