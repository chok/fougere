import { Repository, type Storage } from '@fougere/core';
import Reader from '../entities/Reader.js';
import Notifier from './Notifier.js';

export default class ReaderRepository extends Repository<Reader> {
  constructor(
    readers: Storage<Reader>,
    readonly notifier: Notifier,
  ) {
    super(readers);
  }
}
