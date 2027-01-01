/** What the extensions of the app answer under a path of their own; any other request goes on to Nuxt. */
import { defineEventHandler, getRequestURL, sendWebResponse, toWebRequest } from 'h3';
import { useFougereApp } from '@fougere/app';
import { mounted, Mounts } from '@fougere/app/answer';

export default defineEventHandler(async (event) => {
  const { pathname } = getRequestURL(event);
  if (pathname.startsWith('/_')) return;

  const app = await useFougereApp().catch(() => undefined);
  if (!app || !new Mounts(app).has(pathname)) return;

  const response = await mounted(app, toWebRequest(event));
  if (response) return sendWebResponse(event, response);
});
