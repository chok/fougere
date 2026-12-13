import { Repository } from '@fougere/core';
import Loan from '../entities/Loan.js';
import Reader from '../entities/Reader.js';

export default class LoanRepository extends Repository<Reader, Loan> {}
