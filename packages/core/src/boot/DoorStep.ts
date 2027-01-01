import type { Findings } from '../Findings.js';
import type { Container } from '@fougere/container';
import type { Frond } from '../descriptor/Frond.js';
import { nameOf } from '../descriptor/FrondDescriptor.js';
import type { ProviderEntry } from '../descriptor/ProviderEntry.js';
import type { DoorAround } from '../entry/door.js';
import { Protocols } from '../extension/Protocol.js';
import type { Plugged } from '../wire/Plugged.js';
import { StepPort } from './StepPort.js';

/** What stands at a door, and the addresses of the one handler it is bound to — none for the frond. */
type StandingAtDoor = DoorAround & { at?: ReadonlySet<string> };

/**
 * The step around a request at one door.
 * Ex: `Rest`, whose wrappers stand around every REST request of their frond.
 *
 * Documented: [surfaces](https://fougere.dev/docs/serve/rest-graphql).
 */
export class DoorStep extends StepPort {
  private static readonly byPort = new Map<string, DoorStep>();

  private constructor(
    readonly door: string,
    port: string,
  ) {
    super(port, 'answer', 'the rest of the request');
  }

  /** One per protocol of this process that declares a port. */
  static all(): DoorStep[] {
    return Protocols.entries.flatMap(([door, { port }]) => {
      if (!port) return [];
      const step = DoorStep.byPort.get(port) ?? new DoorStep(door, port);
      DoorStep.byPort.set(port, step);

      return [step];
    });
  }

  /** The step a key is about — `Rest`, or one handler's `Rest<NoteHandler>`. */
  static covering(key: string): DoorStep | undefined {
    return DoorStep.all().find((step) => step.covers(key));
  }

  /** Makes a refusal of this wrapper an answer, so the wrappers outside it still see one. */
  answerRefusals(wrapper: object): void {
    const step = this;
    const { answer } = wrapper as { answer?: (received: object) => Promise<unknown> };
    if (typeof answer !== 'function') return;

    Object.defineProperty(wrapper, 'answer', {
      configurable: true,
      value: async (received: object) => {
        try {
          return await answer.call(wrapper, received);
        } catch (failure) {
          const refused = step.refusedAt(received);
          if (!refused) throw failure;

          return refused(failure);
        }
      },
    });
  }

  /** What stands at this door for a frond, once its wrappers are chained. */
  wrappersOf(
    frond: Frond,
    scope: Container,
    plugged: readonly Plugged[],
    findings: Findings,
  ): StandingAtDoor[] {
    return this.standing(frond, plugged).map(({ key, at }) => {
      if (at) this.refuseUnknownOperations(frond, plugged, key, findings);

      return { door: this.door, ...(at && { at }), around: this.around(scope, key) };
    });
  }

  private around(scope: Container, key: string): DoorAround['around'] {
    return (received, next, refusing) => {
      if (typeof received !== 'object' || received === null) {
        throw new Error(
          `The door '${this.door}' hands its wrappers a ${typeof received}: a wrapper is handed on by what arrived, which must be an object.`,
        );
      }

      return this.hand(scope, key, received, next, refusing);
    };
  }

  /** A wrapper of one handler names its methods after the operations it stands around. */
  private refuseUnknownOperations(
    frond: Frond,
    plugged: readonly Plugged[],
    key: string,
    findings: Findings,
  ): void {
    const wrappers =
      plugged.find((one) => one.frond === frond.name && one.point === key)?.answers ?? [];
    const handler = key.slice(key.indexOf('<') + 1, -1);
    const operations = frond.handlers
      .filter((one) => one.name === handler)
      .flatMap((one) => [...one.operations.keys()]);

    for (const provider of frond.providers.filter((one) =>
      wrappers.includes(nameOf(one)),
    )) {
      for (const method of this.methodsOf(provider).filter(
        (name) => !operations.includes(name),
      )) {
        findings.push({
          severity: 'blocking',
          code: 'door-wrapper-unknown-op',
          frond: frond.name,
          subject: `${nameOf(provider)}.${method}`,
          filePath: provider.filePath,
          message:
            `${nameOf(provider)}.${method} names no operation of ${handler}, which serves ${operations.join(', ')}. ` +
            'Name the method after the operation it stands around.',
        });
      }
    }
  }

  private methodsOf(provider: ProviderEntry): string[] {
    const prototype = provider.ctor.prototype as Record<string, unknown>;

    return Object.getOwnPropertyNames(prototype).filter(
      (name) =>
        name !== 'constructor' &&
        name !== this.gesture &&
        typeof prototype[name] === 'function',
    );
  }
}
