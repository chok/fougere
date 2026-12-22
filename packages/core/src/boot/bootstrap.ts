import type { App } from './App.js';
import { AppBoot } from './AppBoot.js';
import type { CreateAppOptions } from './CreateAppOptions.js';

/** Bootstrap a fougere application. */
export async function createApp(options: CreateAppOptions): Promise<App> {
  return new AppBoot(options).run();
}
