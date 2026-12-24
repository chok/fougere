import { createServer, type Server } from 'node:http';
import type { AddressInfo } from 'node:net';

/** An OpenID Connect provider on this machine, which vouches for one person. */
export class IdentityProvider {
  private constructor(private readonly server: Server, readonly issuer: string) {}

  static async start(person: Record<string, unknown>): Promise<IdentityProvider> {
    const server = createServer((request, response) => {
      const { pathname } = new URL(request.url!, 'http://localhost');
      const answers: Record<string, unknown> = {
        '/.well-known/openid-configuration': { issuer, authorization_endpoint: `${issuer}/authorize`, token_endpoint: `${issuer}/token`, userinfo_endpoint: `${issuer}/userinfo` },
        '/token': { access_token: 'token', token_type: 'Bearer', expires_in: 3600 },
        '/userinfo': person,
      };
      response.setHeader('content-type', 'application/json').end(JSON.stringify(answers[pathname] ?? {}));
    });
    await new Promise<void>((ready) => server.listen(0, ready));
    const issuer = `http://localhost:${(server.address() as AddressInfo).port}`;

    return new IdentityProvider(server, issuer);
  }

  stop(): void {
    this.server.close();
  }
}
