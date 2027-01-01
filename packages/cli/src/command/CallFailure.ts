import { sep } from 'node:path';
import {
  FougereError,
  PublicError,
  Topology,
  type App,
  type FougereConfig,
} from '@fougere/core';
import { LOOPBACK_HOSTS } from '@fougere/transport-http';

/** Why a call failed, for whoever typed it: a refusal in its words, a process to start, or a bug and where it is. */
export class CallFailure {
  constructor(
    private readonly cause: unknown,
    private readonly project: { app: App; config: FougereConfig; root: string },
  ) {}

  /** `usage` follows a refusal of what was typed. */
  message(usage: string): string {
    const { cause } = this;
    if (!(cause instanceof PublicError)) return this.bug();
    if (cause.code === 'VALIDATION_FAILED') return `${cause.message}\n${usage}`;

    return (
      (cause.kind === 'SERVICE_UNAVAILABLE' ? this.silentProcess(cause) : undefined) ??
      cause.message
    );
  }

  /** The process that should have answered, its address and the command that starts it. */
  private silentProcess({ address }: FougereError): string | undefined {
    const { app, config } = this.project;
    const frond = app.fronds.find(({ handlers }) =>
      handlers.some((handler) => handler.address === address),
    )?.name;
    const url = frond && new Topology(config).addresses()[frond];
    if (!url) return undefined;

    const process =
      Object.entries(config.processes ?? {}).find(([, { fronds }]) =>
        fronds.includes(frond),
      )?.[0] ?? frond;
    const isLocal = LOOPBACK_HOSTS.includes(
      new URL(url).hostname.replace(/^\[|\]$/g, ''),
    );

    return `${process} does not answer at ${url}.${isLocal ? `\nStart it: fougere dev ${process}` : ''}`;
  }

  /** What it said, and where it went through the files of the project. */
  private bug(): string {
    const { cause } = this;
    if (!(cause instanceof Error)) return String(cause);
    const root = this.project.root + sep;
    const places = (cause.stack ?? '')
      .split('\n')
      .filter(
        (line) =>
          /^\s+at /.test(line) && line.includes(root) && !line.includes('node_modules'),
      );

    return [
      `${cause.name}: ${cause.message}`,
      ...places.map((line) => line.trim().replace('file://', '').replace(root, '')),
    ].join('\n');
  }
}
