/** What the extensions of the app answer under a path of their own; any other request goes on to Nuxt. */
import { defineEventHandler, getRequestURL, sendWebResponse, toWebRequest } from 'h3';
import { mountedPage } from '@fougere/app/web';
import { stateOf } from './stateOf.js';

export default defineEventHandler(async (event) => {
  if (/^\/(_|__|auth\/)/.test(getRequestURL(event).pathname)) return;

  const response = await mountedPage(toWebRequest(event), { state: stateOf(event) });
  if (response) return sendWebResponse(event, response);
});
