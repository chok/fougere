import type { Emit, Event } from '@fougere/core';
import type Reading from '@fronds/fleet/entities/Reading.js';
import type Recalibrate from '@fronds/fleet/entities/Recalibrate.js';
import type Node from '../entities/Node.js';

/**
 * A device. It announces its readings and listens for orders, and it names no hub.
 *
 * Same shape as the hub's handler: both announce, both listen. Which end is "central" is a
 * fact of deployment, not of code.
 */
export default class SensorHandler {
  private offset = 0;

  constructor(
    private reading: Emit<Reading>,
    private node: Node,
  ) {}

  /** Take a measurement and announce it. */
  async recordReading(node: string): Promise<void> {
    const celsius = Math.round((18 + Math.random() * 4 + this.offset) * 10) / 10;
    await this.reading({ node, celsius, at: new Date() });
  }

  /** Apply a recalibration — if it is for us. The filter is data, not addressing. */
  async apply(event: Event<Recalibrate>): Promise<void> {
    const me = this.node.id;
    if (event.node && event.node !== me) {
      console.log(`\x1b[2m  [${me}] recalibration for ${event.node} — not mine\x1b[0m`);

      return;
    }
    this.offset = event.offset;
    console.log(
      `\x1b[36m  [${me}]\x1b[0m recalibrated, offset ${event.offset > 0 ? '+' : ''}${event.offset}`,
    );
  }
}
