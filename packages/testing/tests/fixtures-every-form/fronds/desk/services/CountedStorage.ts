import { Storage } from '@fougere/core';

/** Stands in front of every storage of its frond. */
export default class CountedStorage extends Storage {
  constructor(inner: Storage) {
    super(inner);
  }
}
