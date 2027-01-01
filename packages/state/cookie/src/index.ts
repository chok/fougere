/** `cookie` — a caller's state kept in a cookie, registered at import. */
import { States } from '@fougere/core';
import type { HttpCarrier } from '@fougere/http';
import { Format, type Accepted } from '@fougere/schema';
import { Cookie } from './Cookie.js';

const COOKIE = Format.object('state/cookie')
  .key('maxAge', Format.count)
  .key('path', Format.text)
  .key('domain', Format.text)
  .key('sameSite', Format.tokens(['lax', 'strict', 'none'] as const))
  .key('secure', Format.flag)
  .key('httpOnly', Format.flag)
  .closed();

export type CookieOptions = Accepted<typeof COOKIE>;

declare module '@fougere/core' {
  interface FougereStates {
    cookie: CookieOptions;
  }
}

States.register('cookie', {
  over: 'http',
  format: COOKIE,
  read: (carrier, names) => {
    const cookies = Cookie.readIn((carrier as HttpCarrier).request.get('cookie'));

    return new Map(
      names.flatMap(({ name }) =>
        cookies.has(name) ? [[name, cookies.get(name)!] as const] : [],
      ),
    );
  },
  write: (carrier, written) => {
    for (const { name, token, options } of written) {
      (carrier as HttpCarrier).response.append(
        'set-cookie',
        new Cookie(name, options as CookieOptions).written(token),
      );
    }
  },
});
