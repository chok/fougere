import { FactModule } from './fact/FactModule.js';
import { TransactionModule } from './frame/TransactionModule.js';
import { RelationModule } from './relation/RelationModule.js';

/** What every app stands on, the first standing outermost in front of the rows. */
export const standard = [TransactionModule, RelationModule, FactModule];
