/**
 * What a handler receives when it declares a port rather than an implementation.
 *
 * Before this, `constructor(private payment: Payment)` resolved — to the BASE class.
 * The handler got an object whose method did not exist and the failure read as a
 * runtime TypeError, from a signature TypeScript had blessed. Nothing was missing;
 * the wrong thing answered.
 */
import one from './fixtures-ports/fronds.js';
import two from './fixtures-ports-two/fronds.js';
import wrapped from './fixtures-ports-wrapped/fronds.js';
import overridden from './fixtures-logger-override/fronds.js';
import wrappedLogger, { masked } from './fixtures-logger-wrapped/fronds.js';
import {
  billing,
  CardPayment,
  Payment,
  RetryingCardPayment,
  StripePayment,
} from './fixtures-ports-deep/fronds.js';
import repository from './fixtures-repository/fronds.js';
import * as declared from './fixtures-ports-implements/fronds.js';
import { memory } from './memory.js';
import { describe, it, expect, vi } from 'vitest';
import type { Container } from '@fougere/container';
import {
  BootError,
  createApp,
  createLocalRunner,
  type FrondDescriptor,
} from '../src/index.js';
import { frond } from '../src/frond/frond.js';
import { Invocation } from '../src/wire/Invocation.js';

describe('a port declared by extension', () => {
  it('hands the handler the implementation, not the base it declared', async () => {
    await using app = await createApp({ fronds: one });

    const out = await createLocalRunner(app)(
      { address: 'checkout', op: 'pay' },
      Invocation.empty,
    );

    expect(out).toEqual({ provider: 'stripe', amountCents: 4990 });
  });

  it('leaves a class that extends nothing scanned under its own name only', async () => {
    await using app = await createApp({ fronds: one });
    const scope = app.resolve<Container>('frond:billing');

    // Registered, as before. And it opened no second key: nothing extends it.
    expect(scope.resolve('Mailer')).toBeInstanceOf(Object);
    expect(scope.has('Payment')).toBe(true);
  });

  it("still answers under the implementation's own name", async () => {
    await using app = await createApp({ fronds: one });
    const scope = app.resolve<Container>('frond:billing');

    const direct = scope.resolve<{ charge(n: number): { provider: string } }>(
      'StripePayment',
    );
    const viaPort = scope.resolve<{ charge(n: number): { provider: string } }>('Payment');

    expect(direct.charge(1).provider).toBe('stripe');
    expect(viaPort.charge(1).provider).toBe('stripe');
  });
});

describe('a port under a port', () => {
  const pay = async (app: Awaited<ReturnType<typeof createApp>>) =>
    createLocalRunner(app)({ address: 'checkout', op: 'pay' }, Invocation.empty);

  it('answers both keys with the class below, the one between never declared', async () => {
    await using app = await createApp({ fronds: billing([Payment, StripePayment]) });

    expect(await pay(app)).toEqual({ payment: 'stripe', card: 'stripe' });
  });

  it('never takes an abstract class between them for a realization', async () => {
    await using app = await createApp({
      fronds: billing([Payment, { ctor: CardPayment, abstract: true }, StripePayment]),
    });

    expect(await pay(app)).toEqual({ payment: 'stripe', card: 'stripe' });
  });

  it('refuses a concrete class between them, which is a second candidate, until `ports:` picks', async () => {
    const fronds = billing([Payment, CardPayment, StripePayment]);

    await expect(createApp({ fronds })).rejects.toThrow(
      /CardPayment and StripePayment both extend Payment/,
    );
    await expect(createApp({ fronds })).rejects.toBeInstanceOf(BootError);

    await using app = await createApp({ fronds, ports: { Payment: 'StripePayment' } });

    expect(await pay(app)).toEqual({ payment: 'stripe', card: 'stripe' });
  });

  it('stands a wrapper in front of the port it asks for, and of none above it', async () => {
    await using app = await createApp({
      fronds: billing([
        Payment,
        StripePayment,
        { ctor: RetryingCardPayment, deps: ['CardPayment'] },
      ]),
    });

    expect(await pay(app)).toEqual({ payment: 'stripe', card: 'retrying(stripe)' });
  });
});

describe('two implementations of one port', () => {
  it('refuses at boot, naming both and the remedy', async () => {
    await expect(createApp({ fronds: two })).rejects.toThrow(
      /OgonePayment|StripePayment/,
    );
    await expect(createApp({ fronds: two })).rejects.toThrow(/ports: \{ Payment:/);
  });

  it('is settled by `ports:`, and the handler charges through the named one', async () => {
    await using app = await createApp({
      fronds: two,
      ports: { Payment: 'OgonePayment' },
    });

    const out = await createLocalRunner(app)(
      { address: 'checkout', op: 'pay' },
      Invocation.empty,
    );

    expect(out).toEqual({ provider: 'ogone', amountCents: 4990 });
  });

  it('refuses a `ports:` entry naming a class that does not extend the port', async () => {
    await expect(
      createApp({ fronds: two, ports: { Payment: 'Mailer' } }),
    ).rejects.toThrow(/No class \w+ extends/);
  });
});

describe('a framework builtin is a port too', () => {
  it('hands the handler the declared subclass, not the default Logger', async () => {
    await using app = await createApp({ fronds: overridden });

    const out = await createLocalRunner(app)(
      { address: 'report', op: 'run' },
      Invocation.empty,
    );

    expect(out).toEqual({ logger: 'AuditLogger', seen: 1 });
  });

  it('stands a wrapper in front of the logger the boot built, and keeps what it carries', async () => {
    await using app = await createApp({ fronds: wrappedLogger });
    const lines: string[] = [];
    const info = vi.spyOn(console, 'info').mockImplementation((...args) => {
      lines.push(args.join(' '));
    });
    const warn = vi.spyOn(console, 'warn').mockImplementation((...args) => {
      lines.push(args.join(' '));
    });

    const out = await createLocalRunner(app)(
      { address: 'report', op: 'run' },
      Invocation.empty,
    );
    // `super(inner)`: what the wrapper leaves out runs on the real logger's line, not on a blank one.
    app
      .resolve<Container>('frond:ops')
      .resolve<{ warn(m: string): void }>('Logger')
      .warn('left as it was');
    info.mockRestore();
    warn.mockRestore();

    expect(out).toEqual({ logger: 'RedactingLogger' });
    expect(lines.filter((line) => line.includes('report ran'))).toEqual([
      expect.stringMatching(/\[app:ops\].* report ran with token=\*\*\*$/),
    ]);
    expect(lines).toEqual(
      expect.arrayContaining([expect.stringMatching(/\[app:ops\].* left as it was$/)]),
    );
  });

  it('leaves the default in place for a frond that declares none', async () => {
    await using app = await createApp({ fronds: one });

    expect(app.resolve<object>('Logger').constructor.name).toBe('Logger');
  });

  it('never treats a prefab base as a port — a repository is not one', async () => {
    await using app = await createApp({ fronds: repository, storageFactory: memory });
    const scope = app.resolve<Container>('frond:mesures');

    expect(scope.has('RepositoryBase')).toBe(false);
  });
});

/**
 * A port may be answered by a CHAIN — the realization, wrapped by whoever stands in front.
 *
 * Wrapping was impossible: a wrapper extends the port, so it was a second implementation
 * and the boot refused it. `StorageGuard` was the only wrapper in the tree, hard-coded for
 * one port. A wrapper is recognized by its form — it extends the port AND asks for it —
 * and the container needs nothing new: a dep is resolved by NAME, so wrapping is a
 * substituted key.
 */
describe('a port answered by a chain', () => {
  const charge = async (
    root: FrondDescriptor[],
    ports?: Record<string, string | readonly string[]>,
  ) => {
    const app = await createApp({
      fronds: root,
      ...(ports ? { ports } : {}),
    });
    const said = (await createLocalRunner(app)(
      { address: 'checkout', op: 'pay' },
      { ...Invocation.empty, params: { amountCents: '100' } },
    )) as { provider: string };
    await app.dispose();

    return said.provider;
  };

  it('wraps the realization when one class stands in front, declared nowhere', async () => {
    // Nothing in `ports:`, nothing in a config — the wrapper's own signature says it.
    expect(await charge(wrapped, { Payment: ['RetryingPayment', 'StripePayment'] })).toBe(
      'retrying(stripe)',
    );
  });

  it('runs the chain from the OUTSIDE in, in the order stated', async () => {
    expect(
      await charge(wrapped, {
        Payment: ['TimingPayment', 'RetryingPayment', 'StripePayment'],
      }),
    ).toBe('timing(retrying(stripe))');

    // The same three classes, the other way round — the order is the statement, not the scan.
    expect(
      await charge(wrapped, {
        Payment: ['RetryingPayment', 'TimingPayment', 'StripePayment'],
      }),
    ).toBe('retrying(timing(stripe))');
  });

  it('refuses two wrappers with no order, and shows the chain to state', async () => {
    // Same refusal two realizations get, one layer out: which stands in front is not a
    // fact about the code.
    await expect(charge(wrapped)).rejects.toThrow(
      /both wrap Payment.*ports: \{ Payment: \['.*'\] \}/s,
    );
  });
});

describe('a wrapper that implements the port rather than extending it', () => {
  const call = async (
    root: FrondDescriptor[],
    op: string,
    ports?: Record<string, string | readonly string[]>,
  ) => {
    await using app = await createApp({ fronds: root, ...(ports ? { ports } : {}) });

    return createLocalRunner(app)({ address: 'checkout', op }, Invocation.empty);
  };

  it('stands in front of the realization, declared by its clause alone', async () => {
    expect(await call(declared.one, 'pay')).toBe('audited(stripe charged 4990)');
  });

  it('hands what it does not write to the inner it was given', async () => {
    expect(await call(declared.one, 'refund')).toBe('stripe refunded 4990');
  });

  it('is ordered by `ports:` like any wrapper, outside in', async () => {
    expect(
      await call(declared.two, 'pay', {
        Payment: ['CapPayment', 'AuditPayment', 'StripePayment'],
      }),
    ).toBe('capped(audited(stripe charged 1000))');
    await expect(call(declared.two, 'pay')).rejects.toThrow(/both wrap Payment/);
  });

  it('is nothing for the port without the clause, however it is shaped', async () => {
    expect(await call(declared.undeclared, 'pay')).toBe('stripe charged 4990');
  });
});

describe('a logger wrapper that implements the logger', () => {
  it('writes what it changes, and loses nothing it leaves out — every other method is the real logger', async () => {
    await using app = await createApp({ fronds: masked });
    const said: string[] = [];
    const info = vi.spyOn(console, 'info').mockImplementation((...args) => {
      said.push(args.join(' '));
    });
    const warn = vi.spyOn(console, 'warn').mockImplementation((...args) => {
      said.push(args.join(' '));
    });

    await createLocalRunner(app)({ address: 'report', op: 'run' }, Invocation.empty);
    const logger = app.resolve<Container>('frond:ops').resolve<{
      warn(m: string): void;
      child(n: string): { warn(m: string): void };
    }>('Logger');
    logger.warn('left as it was');
    logger.child('job').warn('from a child');
    info.mockRestore();
    warn.mockRestore();

    expect(said).toEqual(
      expect.arrayContaining([
        expect.stringMatching(/\[app:ops\].* report ran with token=\*\*\*$/),
        expect.stringMatching(/\[app:ops\].* left as it was$/),
        expect.stringMatching(/\[app:ops:job\].* from a child$/),
      ]),
    );
  });
});

describe('the children of a wrapped logger', () => {
  type Lines = { info(message: string): void; child(name: string): Lines };

  const printed = async (
    root: FrondDescriptor[],
    write: (logger: Lines) => void,
  ): Promise<string[]> => {
    await using app = await createApp({ fronds: root });
    const lines: string[] = [];
    const info = vi.spyOn(console, 'info').mockImplementation((...args) => {
      lines.push(args.join(' '));
    });
    write(app.resolve<Container>('frond:ops').resolve<Lines>('Logger'));
    info.mockRestore();

    return lines;
  };

  it.each([
    ['extends it', wrappedLogger],
    ['implements it', masked],
  ])('stand behind the wrapper too, when it %s', async (_form, root) => {
    const lines = await printed(root, (logger) => {
      logger.child('job').info('ran with token=abc');
      logger.child('job').child('step').info('ran with token=def');
    });

    expect(lines).toEqual([
      expect.stringMatching(/\[app:ops:job\].* ran with token=\*\*\*$/),
      expect.stringMatching(/\[app:ops:job:step\].* ran with token=\*\*\*$/),
    ]);
  });
});

describe('a wrapper in front of what nothing answers', () => {
  class Loud {
    constructor(readonly inner: unknown) {}
  }
  const behind = (port: string) =>
    createApp({
      fronds: [
        frond('blog', { providers: [{ ctor: Loud, deps: [port], implements: [port] }] }),
      ],
    });

  it('refuses the boot naming it, a facade or any other port', async () => {
    await expect(behind('Facade<GhostHandler>')).rejects.toThrow(
      /wrapper-unreached[\s\S]*no frond this process loads serves GhostHandler/,
    );
    await expect(behind('Payment')).rejects.toThrow(
      /wrapper-unreached[\s\S]*nothing in the frond 'blog' answers Payment/,
    );
  });
});
