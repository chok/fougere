/** @vitest-environment jsdom */
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import type { CallRecord } from '@fougere/core';
import { CallTree } from '../src/panel/page/CallTree.js';
import { Page } from '../src/panel/page/Page.js';
import { PanelState } from '../src/panel/page/PanelState.js';
import type { PanelEvents, PanelSnapshot } from '../src/panel/PanelSource.js';
import type { Statement } from '../src/ring/StatementRing.js';

const call = (
  id: number,
  operation: string,
  more: Partial<CallRecord> = {},
): CallRecord => ({
  id,
  seq: id,
  address: 'order',
  operation,
  startedAt: 1_000,
  ms: 10,
  status: 'ok',
  route: 'local',
  ...more,
});
const select = (
  call: number,
  at: number,
  sql = 'select * from items where id = ?',
): Statement => ({
  seq: at,
  call,
  storage: 'main',
  sql,
  subject: 'items',
  verb: 'select',
  parameters: 1,
  ms: 1,
  failed: false,
  at,
});
const snapshot: PanelSnapshot = {
  name: 'shop',
  fronds: ['shop'],
  served: [
    {
      name: 'shop',
      operations: [
        {
          name: 'order.checkout',
          kind: 'command',
          description: 'Take the money.',
          output: 'Order',
          parameters: [],
          handler: 'OrderHandler.checkout',
          file: 'OrderHandler.ts',
          routes: ['POST /api/orders'],
        },
      ],
    },
  ],
  calls: [
    call(1, 'checkout', { ms: 410, door: 'rest' }),
    call(2, 'send', { parent: 1, startedAt: 1_005, ms: 400 }),
    call(3, 'mail', { parent: 1, startedAt: 1_006, ms: 900, isAnnounced: true }),
    call(4, 'place', {
      status: 'refused',
      refusal: {
        code: 'VALIDATION_FAILED',
        message: 'nte: Unknown field',
        fields: [{ path: 'nte', message: 'Unknown field' }],
      },
    }),
    call(5, 'summary', {
      status: 'failed',
      refusal: {
        code: 'TypeError',
        message: 'no <b>customer</b>',
        at: 'fronds/shop/OrderHandler.ts:45',
        trackingId: '7484ebd1',
      },
    }),
  ],
  statements: [select(1, 1_002), select(1, 1_003), select(1, 1_004)],
  lines: [
    {
      seq: 1,
      call: 2,
      level: 'info',
      name: 'app:shop',
      message: 'sent',
      args: ['{"to":"ada"}'],
      at: 1_100,
    },
    { seq: 2, level: 'warn', name: 'boot', message: 'no sources', args: [], at: 900 },
    { seq: 3, level: 'debug', name: 'boot', message: 'registered', args: [], at: 900 },
  ],
};
const stateOf = (): PanelState => {
  const state = new PanelState();
  state.open(snapshot);

  return state;
};

describe('what a call set off', () => {
  const state = stateOf();
  const tree = new CallTree(state, state.calls.get(1)!);

  it('comes in order, the same statement asked again being one', () => {
    expect(
      tree.nodes.map((node) =>
        node.kind === 'statement'
          ? `${node.statements.length} statements`
          : node.kind === 'call'
            ? node.tree.call.operation
            : node.line.message,
      ),
    ).toEqual(['3 statements', 'send', 'mail']);
    expect(tree.counts()).toEqual({ calls: 2, statements: 3 });
  });

  it('is not its own time, but for what an event called, which nobody waits for', () => {
    expect(tree.ownMs()).toBe(410 - 3 - 400);
  });

  it('is waited for once when two run together', () => {
    const together = new PanelState();
    together.open({
      ...snapshot,
      statements: [],
      calls: [
        call(1, 'both', { ms: 100 }),
        call(2, 'one', { parent: 1, startedAt: 1_010, ms: 50 }),
        call(3, 'other', { parent: 1, startedAt: 1_020, ms: 50 }),
      ],
    });

    expect(new CallTree(together, together.calls.get(1)!).ownMs()).toBe(40);
  });
});

describe('the page', () => {
  const listeners = new Map<string, (event: MessageEvent<string>) => void>();
  const send = <Name extends keyof PanelEvents>(name: Name, data: PanelEvents[Name]) =>
    listeners.get(name)!({ data: JSON.stringify(data) } as MessageEvent<string>);
  const main = () => document.getElementById('main')!;
  const go = async (hash: string) => {
    location.hash = hash;
    window.dispatchEvent(new HashChangeEvent('hashchange'));
    await vi.waitFor(() => {});
  };

  beforeEach(async () => {
    location.hash = '';
    document.body.innerHTML =
      '<h1 id="name"></h1><span id="fronds"></span><span id="flight"></span><span id="live"></span><nav id="nav"></nav><main id="main"></main>';
    new Page(
      {
        addEventListener: (name: string, take: never) => {
          listeners.set(name, take);
        },
      },
      async () => ({ width: 0, height: 0, fronds: [], links: [] }),
    ).start();
    send('app', snapshot);
    await vi.waitUntil(() => main().textContent!.includes('order.checkout'));
  });
  afterEach(() => listeners.clear());

  it('lists the calls made from outside, the last one first, and how each ended', () => {
    const rows = [...main().querySelectorAll('.row')].map((row) =>
      row.querySelector('span')!.textContent!.replace(/\s+/g, ' ').trim(),
    );

    expect(rows).toEqual([
      'order.summaryfailed · TypeError: no <b>customer</b>',
      'order.placerefused · nte',
      'order.checkout2 calls · 3 queries',
    ]);
    expect(main().querySelector('small b')).toBeNull();
  });

  it('opens one beside the list, and says what it took and for whom', async () => {
    await go('#calls/all/1');
    const detail = main().querySelector('.detail')!.textContent!;

    for (const said of [
      '410 ms · 7 ms its own · from rest',
      'Take the money.',
      '× 3 identical',
      '400 ms its own',
      'announced',
      'sent',
    ])
      expect(detail).toContain(said);
  });

  it('says where a failure comes from, what its caller was told, and which field was refused', async () => {
    await go('#calls/failed/5');
    expect(main().querySelectorAll('.row')).toHaveLength(1);
    expect(main().querySelector('.reason')!.textContent).toContain(
      'fronds/shop/OrderHandler.ts:45',
    );
    expect(main().querySelector('.reason')!.textContent).toContain('#7484ebd1');

    await go('#calls/refused/4');
    expect(main().querySelector('.reason dl')!.textContent).toBe('nteUnknown field');
    expect(main().textContent).toContain('It never reached the handler.');
  });

  it('keeps apart what no call did, less what only helps whoever writes Fougere', async () => {
    await go('#calls/outside');

    expect(main().textContent).toContain('no sources');
    expect(main().textContent).not.toContain('registered');
  });

  it('says what the app serves and where', async () => {
    await go('#served');

    expect(main().textContent).toContain('POST /api/orders');
  });

  it('starts over with the app, and shows a call before it is over', async () => {
    send('app', { ...snapshot, calls: [], lines: [], statements: [] });
    await vi.waitFor(() => expect(main().textContent).toContain('No call yet.'));
    send('call', call(1, 'wait', { status: 'running', ms: undefined }));

    await vi.waitFor(() => expect(main().textContent).toContain('running…'));
  });
});
