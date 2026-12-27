import { Key } from '../wire/Key.js';
import type { Container } from '@fougere/container';
import { Fronds } from '../descriptor/Fronds.js';
import { OperationRoute } from '../dispatch/OperationRoute.js';
import { OperationCalls } from '../entry/OperationCalls.js';
import { Transports, transportsOf } from '../extension/Transports.js';
import { identityFromEnv } from '../identity/CallIdentity.js';
import { addressOf } from '../wire/Facade.js';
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
  static async open(fronds: Fronds, options: CreateAppOptions): Promise<Remotes | undefined> {
    const { remotes = {}, remoteTransport } = options;
    if (Object.keys(remotes).length === 0) return undefined;
    if (remoteTransport) return new Remotes(fronds, options, transportsOf(remotes, (url) => remoteTransport(url)));

    const identity = await identityFromEnv();
    const open = (url: string, label: string) => Transports.open(url, identity, `processes: the url of '${label}'`);

    return new Remotes(fronds, options, transportsOf(remotes, open));
  }

  /** Answers, from the process that serves it, each facade and each call no frond here does. */
  serve(container: Container, dispatch: AppDispatch, state: StateShape): void {
    const facadeAt = ({ address, surface }: RouteAddress) =>
      new RemoteFacade(address, this.router, () => dispatch.middlewaresOf(address), state, (operation) => this.elsewhere.errorsOf(address, operation, surface), surface);

    container.setFallback((key) => (this.servesFacade(key) ? new OperationCalls(dispatch.dispatcher, addressOf(key)).byArguments() : undefined));
    dispatch.routes.addResolver((at) => (at.surface === undefined || this.servesFacade(Key.facade(at.address))
      ? new OperationRoute('remote', at, (call) => facadeAt(at).execute(at.operation, call.invocation))
      : undefined));
  }

  servesFacade(key: string): boolean {
    if (!new Key(key).handler()) return false;
    const owner = this.fronds.owner(addressOf(key));

    return owner === undefined || owner.isRemote();
  }
}
