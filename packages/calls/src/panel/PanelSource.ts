import type { App, CallRecord } from '@fougere/core';
import type { Recording } from '../Recording.js';
import type { Line } from '../ring/LineRing.js';
import type { Statement } from '../ring/StatementRing.js';
import { ServedModel, type ServedFrond } from '../ServedModel.js';
import { AppShape, type ShapeReport } from '../shape/AppShape.js';

/** An app as a tab opens on it. */
export interface PanelSnapshot {
  name: string;
  /** The fronds this process runs. */
  fronds: string[];
  served: ServedFrond[];
  calls: CallRecord[];
  lines: Line[];
  statements: Statement[];
}

/** What an open tab is told, by the name of the event. */
export interface PanelEvents {
  app: PanelSnapshot;
  call: CallRecord;
  line: Line;
  statement: Statement;
  vitals: { inFlight: number; dropped: number };
}

/** What the panel shows of one app. */
export class PanelSource {
  private readonly served: ServedFrond[];

  private readonly appShape: AppShape;

  constructor(
    private readonly app: App,
    private readonly recording: Recording,
  ) {
    this.served = new ServedModel(app).fronds();
    this.appShape = new AppShape(app, recording.crossings);
  }

  snapshot(): PanelSnapshot {
    const { calls, lines, statements } = this.recording;

    return {
      name: this.app.name,
      fronds: this.served.filter(({ at }) => at === undefined).map(({ name }) => name),
      served: this.served,
      calls: calls.since(0).entries,
      lines: lines.since(0).entries,
      statements: statements.since(0).entries,
    };
  }

  shape(): ShapeReport {
    return this.appShape.report();
  }

  vitals(): PanelEvents['vitals'] {
    return {
      inFlight: this.app.inFlight(),
      dropped: this.recording.calls.since(Infinity).dropped,
    };
  }

  /** Tells what happens as it does, and answers how to stop. */
  follow(
    tell: <Name extends keyof PanelEvents>(name: Name, data: PanelEvents[Name]) => void,
  ): () => void {
    const { calls, lines, statements } = this.recording;
    const releases = [
      calls.watch((call) => tell('call', call)),
      lines.watch((line) => tell('line', line)),
      statements.watch((statement) => tell('statement', statement)),
    ];

    return () => {
      for (const release of releases) release();
    };
  }
}
