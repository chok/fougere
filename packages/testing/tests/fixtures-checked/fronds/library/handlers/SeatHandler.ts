import { ConflictError, Crud } from '@fougere/core';
import type { Create } from '@fougere/schema';
import Seat from '../entities/Seat.js';

export class SoldOut extends ConflictError {
  static override readonly code = 'SOLD_OUT';
}

export default class SeatHandler extends Crud<Seat> {
  override async create(_input: Create<Seat>): Promise<Seat> {
    throw new SoldOut('No seat left');
  }
}
