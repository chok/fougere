import type { ResourceSettings } from '../resource/ResourceSettings.js';

/** What the panel is told once the caller is let in. */
export interface AdminSession {
  title: string;
  surface?: string;
  resources: Record<string, ResourceSettings>;
  /** Who signed in, absent when the app has no sign-in. */
  user?: { name?: string; email?: string };
}
