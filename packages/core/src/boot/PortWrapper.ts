import { Key } from '../wire/Key.js';
import type { ProviderEntry } from '../descriptor/ProviderEntry.js';
import type { Logger } from '../builtin/Logger.js';
import { DoorStep } from './DoorStep.js';

type Built = new (...args: unknown[]) => object;

type Members = Record<PropertyKey, unknown>;

/** A class standing in front of a port: what it does not write, the one behind it answers. */
export class PortWrapper {
  constructor(
    private readonly provider: ProviderEntry,
    private readonly port: string,
  ) {}

  /** The class to build, forwarding to the one behind it. */
  get ctor(): ProviderEntry['ctor'] {
    const step = DoorStep.covering(this.port);
    const wrapsLogger = this.port === 'Logger' && this.provider.deps.includes('Logger');
    if (!this.isForwarding() && !step && !wrapsLogger) return this.provider.ctor;

    const wrapper = this;
    const Written = this.provider.ctor as unknown as Built;
    const Forwarding = class extends Written {
      constructor(...args: unknown[]) {
        super(...args);
        if (wrapsLogger && !Object.hasOwn(Written.prototype as object, 'child'))
          wrapper.keepChildren(this, args, Forwarding);
        if (wrapper.isForwarding()) {
          const inner = args[wrapper.provider.deps.indexOf(wrapper.port)];
          if (new Key(wrapper.port).handler())
            return wrapper.forwardingAtCall(this, inner as Members);
          wrapper.forward(this, inner);
        }
        step?.answerRefusals(this);
      }
    };
    Object.defineProperty(Forwarding, 'name', { value: Written.name });

    return Forwarding as unknown as ProviderEntry['ctor'];
  }

  /** Builds it in front of an instance the framework holds. */
  over<T extends object>(inner: T, resolve: (dependency: string) => unknown): T {
    const Wrapper = this.ctor as unknown as new (...args: unknown[]) => T;

    return new Wrapper(
      ...this.provider.deps.map((dependency) =>
        dependency === this.port ? inner : resolve(dependency),
      ),
    );
  }

  /** A class that extends the port hands on by itself; one that only implements it has to be completed. */
  private isForwarding(): boolean {
    return (
      this.provider.implements?.includes(this.port) === true &&
      this.provider.deps.includes(this.port)
    );
  }

  /** A facade lists its operations only once it answers, so what the wrapper leaves out is looked up at the call. */
  private forwardingAtCall(written: object, inner: Members): object {
    return new Proxy(written, {
      get: (own, name) => {
        const member = (own as Members)[name];

        return typeof member === 'function'
          ? (member.bind(own) as unknown)
          : (member ?? inner[name]);
      },
    });
  }

  /** A child of a wrapped logger is the wrapper again, in front of a child of the one behind. */
  private keepChildren(wrapper: object, args: readonly unknown[], Wrapper: Built): void {
    const position = this.provider.deps.indexOf('Logger');
    const inner = args[position] as Logger;
    Object.defineProperty(wrapper, 'child', {
      value: (name: string) => new Wrapper(...args.with(position, inner.child(name))),
      configurable: true,
    });
  }

  private forward(written: object, inner: unknown): void {
    if (!inner || typeof inner !== 'object') return;

    for (
      let level = Object.getPrototypeOf(inner);
      level && level !== Object.prototype;
      level = Object.getPrototypeOf(level)
    ) {
      for (const name of Object.getOwnPropertyNames(level)) {
        if (name === 'constructor' || name in written) continue;
        const method = (inner as Members)[name];
        if (typeof method !== 'function') continue;
        Object.defineProperty(written, name, {
          value: method.bind(inner),
          configurable: true,
        });
      }
    }
  }
}
