import { standard } from '../module/standard.js';
import type { App } from './App.js';
import { AppBoot } from './AppBoot.js';
import type { CreateAppOptions } from './CreateAppOptions.js';

/** Boots an app from its fronds, on the modules every app stands on. */
export async function createApp(options: CreateAppOptions): Promise<App> {
  return new AppBoot(options, standard).run();
}
