import type { App } from '../../boot/App.js';
import type { Assembly } from '../../boot/Assembly.js';
import { Module } from '../../boot/Module.js';
import LogLine, { CARRIES_LINE, LOG_LINE } from '../../builtin/LogLine.js';
import { Logger } from '../../builtin/Logger.js';
import type { Emit } from '../../wire/Emit.js';
import { addressOf } from '../../wire/Facade.js';
import { Key } from '../../wire/Key.js';
import { Emissions } from './Emissions.js';

/** `Emit<T>`, `Fact<T>` and `Pipe<T>`: who listens to each fact, read once every frond is installed — log lines among them. */
export class FactModule extends Module {
  static override readonly keeps = 'fact';

  private readonly emissions: Emissions;

  private stopAnnouncingLines: (() => void) | undefined;

  constructor(assembly: Assembly) {
    super(assembly);
    const { fronds, container, entityByName, findings, options, remotes } = assembly;

    this.emissions = new Emissions({
      fronds, container, shapes: entityByName, log: new Logger('boot:app'), findings, carrier: options.onEmit, remote: remotes?.router,
    });
  }

  override settle(): void {
    const { fronds, operationModel, membership } = this.assembly;

    for (const handler of fronds.flatMap((frond) => frond.handlers)) {
      this.emissions.note(operationModel.forHandler(handler), Key.facade(handler.address, handler.surface));
    }
    this.emissions.register((facade) => membership.facadeFor(addressOf(facade)));
    this.markLineCarriers();
  }

  override answers(): Partial<App> {
    return {
      listensTo: () => this.emissions.listensTo(),
      deliver: (fact, payload) => this.emissions.deliver(fact, payload),
    };
  }

  /** Hands the lines to whoever listens to them, those of the boot first. */
  override risen(): void {
    if (!this.emissions.listensTo().includes(LOG_LINE)) return;
    const emit = this.assembly.container.resolve<Emit<LogLine>>(Key.emit(LogLine.name));

    this.stopAnnouncingLines = this.assembly.lineBuffer.to(({ at, ...line }) => void emit({ ...line, at: new Date(at) }));
  }

  override release(): void {
    this.stopAnnouncingLines?.();
  }

  /** What carries a log line writes none, or carrying one would announce the next. */
  private markLineCarriers(): void {
    for (const facade of this.emissions.facadesFor(LOG_LINE)) {
      CARRIES_LINE.add(addressOf(facade));
      CARRIES_LINE.add(facade);
    }
  }
}
