import type { Create } from '@fougere/schema';
import Visit from '../entities/Visit.js';

export default class VisitHandler {
  async create(_input: Create<Visit>): Promise<void> {}
}
