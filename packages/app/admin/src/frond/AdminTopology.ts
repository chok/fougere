import type { TopologyReport } from '@fougere/core';

/** The topology the admin draws — `counted` is false where nothing in the process observes its calls. */
export interface AdminTopology extends TopologyReport {
  counted: boolean;
}
