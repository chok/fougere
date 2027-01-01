import { answer } from '@fougere/app/answer';
import type { EntityAddress } from './EntityAddress.js';
import type { CallDoor } from './CallDoor.js';
import type { DoorInput } from './DoorInput.js';

/** The route REST gives each operation. */
export class RestDoor implements CallDoor {
  readonly name = 'rest';

  constructor(private readonly address: EntityAddress) {}

  async call(op: string, { id = '', input }: DoorInput = {}): Promise<unknown> {
    const { app, name } = this.address;
    const { tableOf } = await import('@fougere/adapter-rest');
    const served = tableOf(app).find(
      ({ route }) => route.address === name && route.operationName === op,
    );
    if (!served) throw new Error(`[checkDoors] REST serves no ${name}.${op}`);

    const path = served.segments
      .map((segment) => (segment.startsWith(':') ? encodeURIComponent(id) : segment))
      .join('/');
    const response = await answer(
      app,
      new Request(`http://localhost/${path}`, {
        method: served.route.method,
        ...(input === undefined
          ? {}
          : {
              headers: { 'content-type': 'application/json' },
              body: JSON.stringify(input),
            }),
      }),
      { state: {} },
    );
    if (!response || response.status >= 400)
      throw new Error(
        `[checkDoors] REST answered ${response?.status ?? 'nothing'} on ${name}.${op}`,
      );

    return response.status === 204 ? undefined : response.json();
  }
}
