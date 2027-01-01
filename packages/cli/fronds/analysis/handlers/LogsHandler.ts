import { createHttpTransport } from '@fougere/transport-http/client';
import { identityFromEnv, Topology, type CallPage, type CallRecord } from '@fougere/core';
import { AppAddress } from '../../../src/AppAddress.js';
import ProjectScan from '../services/ProjectScan.js';

/** One address that was asked, and what came back from it. */
export interface CallSource {
  url: string;
  /** The fronds `processes:` runs at this address, when that is where it came from. */
  fronds?: string[];
  cursor: number;
  /** Which start of the app the cursor is of. */
  run?: string;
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

export default class LogsHandler {
  constructor(private projectScan: ProjectScan) {}

  /** Follow the calls of the running apps. */
  async execute(input: {
    url?: string;
    root?: string;
    since?: Record<string, { cursor: number; run?: string }>;
  }): Promise<CallsView> {
    const asked = input.url
      ? [{ url: this.trimmed(input.url) }]
      : await this.addresses(input.root);
    const since = input.since ?? {};
    const identity = await identityFromEnv();

    const read = await Promise.all(
      asked.map(async (one): Promise<CallSource & { calls: CallRecord[] }> => {
        try {
          const page = (await createHttpTransport(one.url, identity)(
            { address: 'rpc', op: 'calls' },
            {
              params: {},
              query: {},
              input: { since: since[one.url]?.cursor ?? 0, run: since[one.url]?.run },
              state: {},
            },
          )) as CallPage;

          return {
            ...one,
            cursor: page.cursor,
            run: page.run,
            inFlight: page.inFlight,
            dropped: page.dropped,
            calls: page.calls,
          };
        } catch (refusal) {
          return {
            ...one,
            cursor: 0,
            ...since[one.url],
            inFlight: 0,
            dropped: 0,
            calls: [],
            refusal: this.reasonOf(refusal as Error),
          };
        }
      }),
    );

    return {
      sources: read.map(({ calls: _calls, ...source }) => source),
      calls: read
        .flatMap(({ url, calls }) => calls.map((call) => ({ ...call, source: url })))
        .sort((a, b) => a.startedAt - b.startedAt || a.seq - b.seq),
    };
  }

  private async addresses(root?: string): Promise<{ url: string; fronds?: string[] }[]> {
    const { config, root: project } = await this.projectScan.at(root);
    const here = AppAddress.url(project);
    const byUrl = Map.groupBy(
      Object.entries(new Topology(config).addresses()),
      ([, url]) => this.trimmed(url),
    );
    const remotes = [...byUrl].map(([url, placed]) => ({
      url,
      fronds: placed.map(([frond]) => frond),
    }));

    return [{ url: here }, ...remotes.filter((one) => one.url !== here)];
  }

  private reasonOf({ message }: Error): string {
    return message.includes("Unknown rpc operation 'calls'")
      ? 'it keeps no calls: add calls() of @fougere/calls to platform:'
      : message;
  }

  /** The address as it is compared, with no slash at its end. */
  private trimmed(url: string): string {
    return url.replace(/\/$/, '');
  }
}
