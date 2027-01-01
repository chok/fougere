import { createSign, generateKeyPairSync } from 'node:crypto';
import { createServer, type Server } from 'node:http';
import type { AddressInfo } from 'node:net';

/** An OpenID Connect provider on this machine: it vouches for one person, in a token signed as a real one is. */
export class IdentityProvider {
  private static readonly CLIENT = 'app';

  private constructor(
    private readonly server: Server,
    readonly issuer: string,
  ) {}

  static async start(person: Record<string, unknown>): Promise<IdentityProvider> {
    const { privateKey, publicKey } = generateKeyPairSync('rsa', { modulusLength: 2048 });
    let nonce: string | null = null;
    const encoded = (value: unknown) =>
      Buffer.from(JSON.stringify(value)).toString('base64url');
    const signed = (claims: Record<string, unknown>) => {
      const content = `${encoded({ alg: 'RS256', kid: 'key', typ: 'JWT' })}.${encoded(claims)}`;

      return `${content}.${createSign('RSA-SHA256').update(content).sign(privateKey, 'base64url')}`;
    };
    const server = createServer((request, response) => {
      const { pathname, searchParams } = new URL(request.url!, issuer);
      if (pathname === '/authorize') {
        nonce = searchParams.get('nonce');
        response
          .writeHead(302, {
            location: `${searchParams.get('redirect_uri')}?code=code&state=${searchParams.get('state')}`,
          })
          .end();

        return;
      }
      const now = Math.floor(Date.now() / 1000);
      const answers: Record<string, unknown> = {
        '/.well-known/openid-configuration': {
          issuer,
          authorization_endpoint: `${issuer}/authorize`,
          token_endpoint: `${issuer}/token`,
          userinfo_endpoint: `${issuer}/userinfo`,
          jwks_uri: `${issuer}/jwks`,
          id_token_signing_alg_values_supported: ['RS256'],
        },
        '/jwks': {
          keys: [
            {
              ...publicKey.export({ format: 'jwk' }),
              kid: 'key',
              alg: 'RS256',
              use: 'sig',
            },
          ],
        },
        '/token': {
          access_token: 'token',
          token_type: 'Bearer',
          expires_in: 3600,
          id_token: signed({
            ...person,
            nonce,
            iss: issuer,
            aud: IdentityProvider.CLIENT,
            iat: now,
            exp: now + 300,
          }),
        },
        '/userinfo': person,
      };
      response
        .setHeader('content-type', 'application/json')
        .end(JSON.stringify(answers[pathname] ?? {}));
    });
    await new Promise<void>((ready) => server.listen(0, ready));
    const issuer = `http://localhost:${(server.address() as AddressInfo).port}`;

    return new IdentityProvider(server, issuer);
  }

  stop(): void {
    this.server.close();
  }
}
