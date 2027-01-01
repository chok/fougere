import { Key } from '../wire/Key.js';
import type { Container } from '@fougere/container';
import { Fronds } from '../descriptor/Fronds.js';
import { OperationRoute } from '../dispatch/OperationRoute.js';
import { OperationCalls } from '../entry/OperationCalls.js';
import { Transports } from '../extension/Transports.js';
import { identityFromEnv } from '../identity/CallIdentity.js';
import type { RouteAddress } from '../wire/RouteAddress.js';
import type { StateShape } from '../wire/StateShape.js';
import type { Transport } from '../wire/Transport.js';
import type { AppDispatch } from './AppDispatch.js';
import type { CreateAppOptions } from './CreateAppOptions.js';
import { RemoteFacade } from './RemoteFacade.js';
import { RemoteRouter } from './RemoteRouter.js';

/** The other processes this app reaches: a transport to each, opened at boot, and which of them serves what. */
export class Remotes {
  readonly router: RemoteRouter;

  /** The fronds the others run, as this project writes them. */
  private readonly elsewhere: Fronds;

  private constructor(
    private readonly fronds: Fronds,
    { remotes: urls = {}, elsewhere = [] }: CreateAppOptions,
    readonly transportAt: (url: string) => Transport,
  ) {
    this.elsewhere = Fronds.list([...fronds.remote(), ...elsewhere]);
    this.router = new RemoteRouter(urls, transportAt);
  }

  /** `undefined` when every frond runs here. */
  static async open(
    fronds: Fronds,
    options: CreateAppOptions,
  ): Promise<Remotes | undefined> {
    const { remotes = {}, remoteTransport } = options;
    if (Object.keys(remotes).length === 0) return undefined;
    if (remoteTransport)
      return new Remotes(
        fronds,
        options,
        Remotes.opened(remotes, (url) => remoteTransport(url)),
      );

    const identity = await identityFromEnv();
    const open = (url: string, label: string) =>
      Transports.open(url, identity, `processes: the url of '${label}'`);

    return new Remotes(fronds, options, Remotes.opened(remotes, open));
  }

  /** One transport per address, opened at boot. */
  private static opened(
    urls: Record<string, string>,
    open: (url: string, label: string) => Transport,
  ): (url: string) => Transport {
    const transports = new Map<string, Transport>();
    for (const [label, url] of Object.entries(urls)) {
      if (!transports.has(url)) transports.set(url, open(url, label));
    }

    return (url) => {
      const transport = transports.get(url);
      if (!transport)
        throw new Error(
          `No transport was opened for '${url}': \`processes:\` places no frond there.`,
        );

      return transport;
    };
  }

  /** Answers, from the process that serves it, each facade and each call no frond here does. */
  serve(container: Container, dispatch: AppDispatch, state: StateShape): void {
    const facadeAt = ({ address, surface }: RouteAddress) =>
      new RemoteFacade(
        address,
        this.router,
        () => dispatch.middlewaresOf(address),
        state,
        (operation) => this.elsewhere.errorsOf(address, operation, surface),
        surface,
      );

    container.setFallback((key) =>
      this.servesFacade(key)
        ? new OperationCalls(dispatch.dispatcher, Key.address(key)).byArguments()
        : undefined,
    );
    dispatch.routes.addResolver((at) =>
      at.surface === undefined || this.servesFacade(Key.facade(at.address))
        ? new OperationRoute('remote', at, (call) =>
            facadeAt(at).execute(at.operation, call.invocation),
          )
        : undefined,
    );
  }

  servesFacade(key: string): boolean {
    if (!new Key(key).handler()) return false;
    const owner = this.fronds.owner(Key.address(key));

    return owner === undefined || owner.isRemote();
  }
}
