import { join } from 'node:path';
import { answer } from '@fougere/app/answer';
import { AppClient, type Fetcher } from '@fougere/app/client';
import type { App } from '@fougere/core';
import type { IdentityCard } from '@fougere/core/contract';
import { email, entity, json, text } from '@fougere/schema';
import { bootApp } from '@fougere/defaults';
import type { ResourceSettings } from '../src/resource/ResourceSettings.js';
import { AdminModel } from '../src/resource/AdminModel.js';

class User extends entity({ email: email() }) {}

/** The shop of `fixtures-shop`, booted, and a browser's way to call it. */
export async function shop(): Promise<{
  app: App;
  fetcher: Fetcher;
  client: AppClient;
  model: (settings?: Record<string, ResourceSettings>) => Promise<AdminModel>;
}> {
  const app = await bootApp(join(import.meta.dirname, 'fixtures-shop'), {
    extensions: [{ name: 'role', state: { role: text(), user: json(User) } }],
  });
  const fetcher: Fetcher = async <T>(
    url: string,
    { method, body }: { method: 'POST'; body: unknown },
  ) => {
    const response = await answer(
      app,
      new Request(new URL(url, 'http://localhost'), {
        method,
        body: JSON.stringify(body),
      }),
    );

    return (await response!.json()) as T;
  };
  const client = new AppClient(fetcher);

  return {
    app,
    fetcher,
    client,
    model: async (settings) =>
      new AdminModel(
        (await client.send({ address: 'rpc', op: 'discover' })) as IdentityCard,
        settings,
      ),
  };
}
