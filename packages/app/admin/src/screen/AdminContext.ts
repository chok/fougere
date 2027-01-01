import { createContext, useContext } from 'react';
import { useTranslate } from 'react-admin';
import type { AppClient } from '@fougere/app/client';
import type { AdminModel } from '../resource/AdminModel.js';
import type { AdminRenderers } from './AdminRenderers.js';

/** What every screen reads beside what React Admin gives it. */
export interface AdminContextValue {
  title: string;
  model: AdminModel;
  client: AppClient;
  renderers: AdminRenderers;
}

export const AdminContext = createContext<AdminContextValue | undefined>(undefined);

export function useAdmin(): AdminContextValue {
  const context = useContext(AdminContext);
  if (!context) throw new Error('This component is drawn inside <FougereAdmin> alone.');

  return context;
}

/** A sentence of the panel, under a key an i18n provider may fill. Ex: `fougere.admin.list.refused`. */
export function useWords(): (
  key: string,
  sentence: string,
  options?: Record<string, unknown>,
) => string {
  const translate = useTranslate();

  return (key, sentence, options) =>
    translate(`fougere.admin.${key}`, { _: sentence, ...options });
}
