import type { IdentityCard } from '../wire/card/IdentityCard.js';
import type { App } from './App.js';
import { AppCard, type CardReader } from './AppCard.js';

/** Serialize what the app hosts, for one audience — a page reads only what it may call. */
export function identityCardOf(app: App, surface?: string, reader: CardReader = 'process'): IdentityCard {
  return new AppCard(app, surface, reader).write();
}
