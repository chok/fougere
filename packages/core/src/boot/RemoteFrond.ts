import type { Frond } from '../descriptor/Frond.js';
import { facadeKeyOf } from '../wire/Facade.js';
import type { Assembly } from './Assembly.js';

/** A frond another process serves: its contracts are known here, and nothing of it is built. */
export class RemoteFrond {
  constructor(private readonly frond: Frond, private readonly assembly: Assembly) {}

  install(): void {
    const { name, url, handlers } = this.frond;
    const { operationModel, effectiveByKey, emissions, log, plugged } = this.assembly;

    log.child(name).info('declared remote — not hosted locally');
    plugged.push({ point: 'served at', by: 'name', frond: name, answers: [url ?? 'another process'] });
    for (const handler of handlers) {
      const key = facadeKeyOf(handler.address, handler.surface);
      const operations = operationModel.forHandler(handler);
      effectiveByKey.set(key, operations);
      emissions.note(operations, key);
    }
  }
}
