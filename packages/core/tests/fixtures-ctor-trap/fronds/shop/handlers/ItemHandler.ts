import { Repository } from '../../../../../src/prefab/Repository.js';
import type { Storage } from '../../../../../src/storage/Storage.js';
import Item from '../entities/Item.js';

/** Declares a constructor of its own: it asks for the rows and hands them to its base. */
export default class ItemHandler extends Repository<Item> {
  constructor(storage: Storage<Item>, _clock: Logger) {
    super(storage);
  }
}

declare class Logger {
  info(m: string): void;
}
