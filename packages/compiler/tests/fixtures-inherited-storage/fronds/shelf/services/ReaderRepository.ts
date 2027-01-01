import { Repository, type Storage } from '@fougere/core';
import Loan from '../entities/Loan.js';
import Reader from '../entities/Reader.js';

/** Asks for a storage beside its own. */
export default class ReaderRepository extends Repository<Reader> {
  constructor(
    readers: Storage<Reader>,
    readonly loans: Storage<Loan>,
  ) {
    super(readers);
  }
}
