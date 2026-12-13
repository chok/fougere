import { Repository, type Storage, type Together } from '@fougere/core';
import Fine from '../entities/Fine.js';
import Loan from '../entities/Loan.js';

export default class LoanRepository extends Repository<Loan, Fine> {
  constructor(loans: Storage<Loan>, fines: Storage<Fine>, private frame: Together<[Loan, Fine]>) { super(loans, fines); }

  lend(bookId: string): Promise<void> {
    return this.frame.run(async ([loans]) => { await loans.create({ bookId }); });
  }
}
