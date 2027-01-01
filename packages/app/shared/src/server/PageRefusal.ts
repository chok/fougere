import { answerAt } from '@fougere/core';
import { PageDoor } from '@fougere/transport-http/receive';

/** A call answered before any operation ran, in the words a page reads a refusal in. */
export class PageRefusal {
  constructor(private readonly failure: unknown) {}

  async answer(request: Request): Promise<Response> {
    const door = new PageDoor(
      async () => {
        throw this.failure;
      },
      { state: {} },
    );

    return Response.json(await answerAt(door, await request.json().catch(() => ({}))));
  }
}
