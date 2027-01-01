import { CollectorModule } from './collector/CollectorModule.js';
import { EventModule } from './event/EventModule.js';
import { TransactionModule } from './frame/TransactionModule.js';
import { PresenterModule } from './presenter/PresenterModule.js';
import { RelationModule } from './relation/RelationModule.js';
import { StateModule } from './state/StateModule.js';
import { ValueModule } from './value/ValueModule.js';

/** What every app stands on, the first standing outermost in front of the rows. */
export const standard = [
  TransactionModule,
  RelationModule,
  CollectorModule,
  PresenterModule,
  ValueModule,
  EventModule,
  StateModule,
];
