import { createHttpTransport } from '@fougere/transport-http/client';
import { identityFromEnv, Topology, type CallPage, type CallRecord } from '@fougere/core';
import ProjectScan from '../services/ProjectScan.js';

const LOCAL = 'http://127.0.0.1:3000';

function local(): string {
  return trimmed(process.env.FOUGERE_URL || LOCAL);
}

/** One address that was asked, and what came back from it. */
export interface CallSource {
  url: string;
  /** The fronds `processes:` runs at this address, when that is where it came from. */
  fronds?: string[];
  cursor: number;
  inFlight: number;
  dropped: number;
  /** Present instead of the numbers when the address did not answer, or serves no log. */
  refusal?: string;
}

/** Every app of this project, read at once. */
export interface CallsView {
  sources: CallSource[];
  /** Every call, oldest first, each carrying the address it was read from. */
  calls: (CallRecord & { source: string })[];
}

export default class DevtoolsHandler {
  constructor(private projectScan: ProjectScan) {}

  /** Read what the running apps have dispatched since a cursor per address. */
  async execute(input: { url?: string; root?: string; since?: Record<string, number> }): Promise<CallsView> {
    const asked = input.url ? [{ url: trimmed(input.url) }] : await this.addresses(input.root);
    const since = input.since ?? {};
    const identity = await identityFromEnv();

    const read = await Promise.all(asked.map(async (one): Promise<CallSource & { calls: CallRecord[] }> => {
      try {
        const page = await createHttpTransport(one.url, identity)(
          { address: 'rpc', op: 'calls' },
          { params: {}, query: {}, input: { since: since[one.url] ?? 0 }, state: {} },
        ) as CallPage;

        return { ...one, cursor: page.cursor, inFlight: page.inFlight, dropped: page.dropped, calls: page.calls };
      } catch (err) {
        return { ...one, cursor: since[one.url] ?? 0, inFlight: 0, dropped: 0, calls: [], refusal: said(err) };
      }
    }));

    return {
      sources: read.map(({ calls: _calls, ...source }) => source),
      calls: read
        .flatMap(({ url, calls }) => calls.map((call) => ({ ...call, source: url })))
        .sort((a, b) => a.startedAt - b.startedAt || a.seq - b.seq),
    };
  }

  private async addresses(root?: string): Promise<{ url: string; fronds?: string[] }[]> {
    const { config } = await this.projectScan.at(root);
    const here = local();
    const byUrl = Map.groupBy(Object.entries(Topology.of(config).addresses()), ([, url]) => trimmed(url));
    const remotes = [...byUrl].map(([url, placed]) => ({ url, fronds: placed.map(([frond]) => frond) }));

    return [{ url: here }, ...remotes.filter((one) => one.url !== here)];
  }
}

function trimmed(url: string): string {
  return url.replace(/\/$/, '');
}

function said(err: unknown): string {
  return err instanceof Error ? err.message : String(err);
}
