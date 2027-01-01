import type { Plugged } from '@fougere/core';
import ProjectScan from '../services/ProjectScan.js';
import type Ports from '../entities/Ports.js';

export default class PortsHandler {
  constructor(private projectScan: ProjectScan) {}

  /** Show what answers each port. */
  async execute(input: Omit<Ports, 'json' | 'all'>): Promise<readonly Plugged[]> {
    const scan = await this.projectScan.at(input.root ?? undefined);
    const { bootApp } = await import('@fougere/defaults');
    const app = await bootApp(scan.root, {
      extensions: [{ name: 'schema' }, { name: 'seeds' }, { name: 'calls' }],
    });
    try {
      return app.extensionPoints();
    } finally {
      await app.dispose();
    }
  }
}
