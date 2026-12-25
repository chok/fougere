/** @fougere/defaults — the conventional boot, declared once. */
import '@fougere/transport-http';

export { appOptionsOf, boot, bootApp, type BootAppOptions } from './boot/boot.js';
export type { BootOptions } from './boot/ProjectBoot.js';
export { ProcessOptions, type ProcessStart } from './boot/ProcessOptions.js';
export { refusalsOf } from './boot/refusalsOf.js';
export { layerOf, resolveStorage, storageFrom } from './storage/resolveStorage.js';
export type { SourceEntities } from './storage/SourceEntities.js';
export type { ResolvedStorage } from './storage/ResolvedStorage.js';
