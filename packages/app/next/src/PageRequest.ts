import { headers } from 'next/headers.js';
import { unstable_rethrow as rethrowOwn } from 'next/navigation.js';
import { connection } from 'next/server.js';

/** The request a server page is rendered for. */
export class PageRequest {
  /**
   * What it carries, `undefined` where the code runs for no request: a script, a cached function.
   * Asked before anything else: a page that calls an operation waits for its visitor, where Next would render it while it builds.
   */
  static async headers(): Promise<Headers | undefined> {
    try {
      await connection();

      return await headers();
    } catch (refusal) {
      rethrowOwn(refusal);

      return undefined;
    }
  }
}
