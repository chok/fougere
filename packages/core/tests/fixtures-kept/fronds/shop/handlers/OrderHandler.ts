import Ledger from '../services/Ledger.js';
import Clock from '../services/Clock.js';

export default class OrderHandler {
  constructor(_ledger: Ledger, _clock: Clock) {}

  async list(): Promise<string[]> {
    return [];
  }
}
