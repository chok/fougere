import type { Fetcher } from './Fetcher.js';

/** The browser's way to reach the app. Same-origin, so no base URL to configure. */
export const fetcher: Fetcher = async <T>(
  url: string,
  options: { method: 'POST'; body: unknown },
): Promise<T> => {
  const response = await fetch(url, {
    method: options.method,
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify(options.body),
  });

  return (await response.json()) as T;
};
