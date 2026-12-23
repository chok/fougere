import type { Dialect as KyselyDialect } from 'kysely';
import { Driver } from '../driver/Driver.js';
import { Dialect } from './Dialect.js';

/** An engine another program serves, reached at a url. */
export abstract class Server extends Dialect {
  /** Connects to a database, over the packages the app at `from` installed. */
  open(url: string, from?: string): KyselyDialect {
    return this.connect(url, new Driver(this, from).modules());
  }

  /** `modules` are those of `packages`, in that order. */
  protected abstract connect(url: string, modules: any[]): KyselyDialect;
}
