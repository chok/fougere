import { registries } from '../module/registries.js';
import { standard } from '../module/standard.js';
import type { Reason } from '../Reason.js';
import type { App } from './App.js';
import { AppBoot } from './AppBoot.js';
import type { CreateAppOptions } from './CreateAppOptions.js';

/** Boots an app from its fronds, on the modules every app stands on. */
export async function createApp(options: CreateAppOptions): Promise<App> {
  return new AppBoot(options, standard, registries).run();
}

/**
 * Why an app would not start, without starting it: nothing is opened, sent or written.
 * Ex: `[{ code: 'port-implemented-twice', … }]`, empty when nothing stands in the way.
 */
export async function bootRefusals(
  options: CreateAppOptions,
): Promise<readonly Reason[]> {
  return new AppBoot(options, standard, registries).refusals();
}
