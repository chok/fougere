import {
  Call,
  ConflictError,
  createApp,
  Event,
  frond,
  RouteAddress,
  type App,
  type Emit,
  type Extension,
  type Facade,
  type Logger,
} from '@fougere/core';
import { entity, text } from '@fougere/schema';
import { calls, type CallsOptions } from '../src/index.js';

export class Placed extends entity({ order: text() }) {}

interface Stock {
  reserve(title: string): Promise<string>;
}

class StockHandler {
  constructor(private readonly logger: Logger) {}

  async reserve(title: string): Promise<string> {
    this.logger.info(`reserving ${title}`);

    return title;
  }
}

class OrderHandler {
  constructor(
    private readonly stock: Facade<Stock>,
    private readonly placed: Emit<Placed>,
  ) {}

  async place(title: string): Promise<string> {
    const reserved = await this.stock.reserve(title);
    await this.placed({ order: reserved });

    return reserved;
  }

  async refuse(): Promise<void> {
    throw new ConflictError('Not today.');
  }

  async crash(): Promise<void> {
    throw new TypeError('x is undefined');
  }

  async wait(): Promise<void> {
    await new Promise((ready) => setTimeout(ready, 60));
  }
}

class MailHandler {
  async send(_event: Event<Placed>): Promise<void> {}
}

/** Two fronds that call each other, an event between them, and the package over them. */
export function shop(
  options: CallsOptions = {},
  others: readonly Extension[] = [],
): Promise<App> {
  return createApp({
    fronds: [
      frond('stock', {
        handlers: [
          {
            ctor: StockHandler,
            deps: ['Logger'],
            operations: { reserve: { params: { title: 'string' } } },
          },
        ],
      }),
      frond('shop', {
        entities: [Placed],
        handlers: [
          {
            ctor: OrderHandler,
            deps: [
              ['Facade', 'StockHandler'],
              ['Emit', Placed],
            ],
            operations: {
              place: { params: { title: 'string' } },
              refuse: { params: {} },
              crash: { params: {} },
              wait: { params: {} },
            },
          },
          {
            ctor: MailHandler,
            deps: [],
            operations: { send: { params: { event: Event(Placed) } } },
          },
        ],
      }),
    ],
    extensions: [calls(options), ...others],
  });
}

/** Asks an operation as a visitor would, whatever it answers. */
export async function ask(
  app: App,
  operation: string,
  params: Record<string, string> = {},
): Promise<void> {
  await app
    .dispatch(new Call(new RouteAddress({ address: 'order', operation }), { params }))
    .catch(() => undefined);
}
