/** What a receiver does of a caller that leaves, lies, or sends anything at all. */
import { connect } from 'node:net';
import { createServer, type Server, type ServerResponse } from 'node:http';
import type { AddressInfo } from 'node:net';
import { afterEach, describe, expect, it } from 'vitest';
import { Invocation, type InvocationContext, type Transport } from '@fougere/core';
import {
  createHttpTransport,
  handleRpc,
  receive,
  serve,
  type RpcResponse,
  type RunningReceiver,
} from '../src/index.js';

const message = (params: unknown, method = 'post.list') => ({
  jsonrpc: '2.0',
  id: 1,
  method,
  params,
});
const send = async (port: number, body: unknown, headers: Record<string, string> = {}) =>
  fetch(`http://127.0.0.1:${port}/_fougere/call`, {
    method: 'POST',
    headers,
    body: JSON.stringify(body),
    signal: AbortSignal.timeout(2_000),
  });

describe('a receiver', () => {
  let receiver: RunningReceiver | undefined;
  afterEach(async () => {
    await receiver?.close();
    receiver = undefined;
  });

  it('outlives a caller that leaves in the middle of its body', async () => {
    receiver = await serve(async () => 'here');
    const { port } = receiver;
    await new Promise<void>((resolve) => {
      const socket = connect(port, '127.0.0.1', () => {
        socket.write(
          'POST /_fougere/call HTTP/1.1\r\nHost: x\r\nContent-Length: 1000\r\n\r\n{"json',
        );
        setTimeout(() => {
          socket.destroy();
          setTimeout(resolve, 100);
        }, 50);
      });
    });

    expect(await (await send(port, message({}))).json()).toMatchObject({
      result: 'here',
    });
  });

  it('answers a failure when the result cannot be written as JSON', async () => {
    receiver = await serve(async () => ({ total: 1n }));

    expect(await (await send(receiver.port, message({}))).json()).toMatchObject({
      id: 1,
      error: {
        data: {
          code: 'INTERNAL_ERROR',
          message: 'Internal error',
          address: 'post',
          operation: 'list',
        },
      },
    });
  });

  it('that verifies refuses a call nobody signed, with no other option', async () => {
    const verify = async () => ({ caller: 'shop', state: {} });
    const claimed = message({ state: { user: { role: 'admin' } } });
    receiver = await serve(async (_call, { state }) => state, { verify });

    expect(await (await send(receiver.port, claimed)).json()).toMatchObject({
      error: { data: { code: 'UNAUTHORIZED' } },
    });
    const overWeb = await receive(async (_call, { state }) => state, { verify })(
      new Request('http://x/_fougere/call', {
        method: 'POST',
        body: JSON.stringify(claimed),
      }),
    );
    expect(await overWeb.json()).toMatchObject({
      error: { data: { code: 'UNAUTHORIZED' } },
    });
  });

  it('never takes a browser for a process, even with nothing beside the calls', async () => {
    const seen: InvocationContext[] = [];
    receiver = await serve(async (_call, invocation) => {
      seen.push(invocation);

      return null;
    });

    expect(
      (
        await send(receiver.port, message({ state: { user: 'admin' } }), {
          origin: 'http://elsewhere',
        })
      ).status,
    ).toBe(404);
    expect(seen).toEqual([]);
  });
});

describe('what a message carries', () => {
  const seen: InvocationContext[] = [];
  const runner: Transport = async (_call, invocation) => {
    seen.push(invocation);

    return null;
  };
  const answerTo = async (params: unknown) =>
    (await handleRpc(runner, message(params))) as Extract<
      RpcResponse,
      { error: unknown }
    >;

  it.each([
    ['abc', '`params` is not an object'],
    [[1], '`params` is not an object'],
    [{ params: 'abc' }, '`params` is not an object'],
    [{ query: 5 }, '`query` is not an object'],
    [{ state: 'root' }, '`state` is not an object'],
    [{ state: [1] }, '`state` is not an object'],
    [{ args: { a: 1 } }, '`args` is not a list'],
    [{ trace: 5 }, '`trace` is not a text'],
    [{ runAt: 'now' }, '`runAt` is not a number'],
    [{ constructor: 1 }, "Unknown invocation member 'constructor'"],
  ])('%j is refused, saying what is wrong', async (params, why) => {
    seen.length = 0;

    expect((await answerTo(params)).error.data).toMatchObject({
      code: 'BAD_REQUEST',
      message: expect.stringContaining(why),
    });
    expect(seen).toEqual([]);
  });

  it('reads `null` as left out, but for the input, where it is a value', async () => {
    seen.length = 0;
    await answerTo({ params: null, state: null, args: null, input: null });

    expect(seen).toEqual([
      {
        params: {},
        query: {},
        state: {},
        input: null,
        trace: undefined,
        fromAnotherProcess: true,
      },
    ]);
  });
});

describe('a far side that answers badly', () => {
  const call = { address: 'post', op: 'list' };
  let far: Server | undefined;
  const farAnswering = async (answer: (response: ServerResponse) => void) => {
    far = createServer((request, response) => {
      request.resume();
      response.writeHead(200);
      answer(response);
    });
    await new Promise<void>((resolve) => {
      far!.listen(0, '127.0.0.1', resolve);
    });

    return createHttpTransport(
      `http://127.0.0.1:${(far.address() as AddressInfo).port}`,
      { timeoutMs: 200 },
    );
  };
  afterEach(() => {
    far?.closeAllConnections();
    far?.close();
  });

  it('too slowly is a timeout, though its first bytes came', async () => {
    const transport = await farAnswering((response) => {
      response.write('{"json');
    });

    await expect(transport(call, Invocation.empty)).rejects.toMatchObject({
      code: 'GATEWAY_TIMEOUT',
    });
  });

  it('and leaves before the end is unreachable', async () => {
    const transport = await farAnswering((response) => {
      response.write('{"json');
      setTimeout(() => response.destroy(), 30);
    });

    await expect(transport(call, Invocation.empty)).rejects.toMatchObject({
      code: 'SERVICE_UNAVAILABLE',
    });
  });

  it.each(['a text', null, 5, { no: 'code' }])(
    'with the error %j says so, and repeats its message',
    async (data) => {
      const transport = await farAnswering((response) => {
        response.end(
          JSON.stringify({
            jsonrpc: '2.0',
            id: 1,
            error: { code: -32000, message: 'disk full', data },
          }),
        );
      });

      await expect(transport(call, Invocation.empty)).rejects.toMatchObject({
        code: 'BAD_GATEWAY',
        message: expect.stringContaining('disk full'),
      });
    },
  );

  it('is asked again under Bun too, which names a refused connection its own way', async () => {
    let sent = 0;
    const transport = createHttpTransport('http://peer', {
      fetch: async () => {
        sent++;
        if (sent === 1)
          throw Object.assign(new Error('Unable to connect'), {
            code: 'ConnectionRefused',
          });

        return Response.json({ jsonrpc: '2.0', id: 1, result: 'answered' });
      },
    });

    await expect(transport(call, Invocation.empty)).resolves.toBe('answered');
  });
});
