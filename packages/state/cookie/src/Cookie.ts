import type { CookieOptions } from './index.js';

/** One cookie, as `state:` says it is kept. */
export class Cookie {
  constructor(
    private readonly name: string,
    private readonly options: CookieOptions,
  ) {}

  /** What a caller sent, by name. */
  static readIn(header: string | null): Map<string, string> {
    return new Map(
      (header ?? '').split(';').flatMap((pair) => {
        const equals = pair.indexOf('=');

        return equals <= 0
          ? []
          : [[pair.slice(0, equals).trim(), pair.slice(equals + 1).trim()] as const];
      }),
    );
  }

  /** The `set-cookie` holding `value`; without one, the cookie goes. */
  written(value: string | undefined): string {
    const {
      path = '/',
      sameSite = 'lax',
      httpOnly = true,
      secure,
      domain,
      maxAge,
    } = this.options;
    const seconds = value === undefined ? 0 : maxAge;

    return [
      `${this.name}=${value ?? ''}`,
      `Path=${path}`,
      `SameSite=${sameSite[0]!.toUpperCase()}${sameSite.slice(1)}`,
      ...(httpOnly ? ['HttpOnly'] : []),
      ...(secure || sameSite === 'none' ? ['Secure'] : []),
      ...(domain ? [`Domain=${domain}`] : []),
      ...(seconds === undefined ? [] : [`Max-Age=${seconds}`]),
    ].join('; ');
  }
}
