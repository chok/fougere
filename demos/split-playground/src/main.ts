import { createApp, createLocalRunner, Invocation, type App } from '@fougere/core';
import { fronds } from './fronds.ts';
import { localStorageSource } from './platform/localStorage.ts';
import { receive } from '@fougere/transport-http/receive';

declare const __SOURCES__: Record<string, string>;

type Frond = 'pricing' | 'catalog';
type Entry = {
  from: string;
  to: string;
  method: string;
  outcome: string;
  ms?: number;
  sent: number;
};
type Process = { worker: Worker; alive: boolean; fronds: string[] };

const SPLITTABLE: Frond[] = ['pricing', 'catalog'];
const URLS: Record<Frond, string> = {
  pricing: 'http://pricing.internal:4610',
  catalog: 'http://catalog.internal:4620',
};
const state = {
  split: { pricing: false, catalog: false } as Record<Frond, boolean>,
  latency: 20,
  timeoutMs: 1000,
  silent: true,
  platform: false,
  lose: 0,
  client: true,
};
const processes = new Map<string, Process>();
const pending = new Map<number, { origin: string; id: number; entry: Entry }>();
const answers = new Map<number, (data: any) => void>();
let entries: Entry[] = [];
let nextNet = 0;
let nextCall = 0;
let generation = 0;
const RATES: Record<string, number> = { EUR: 1, USD: 1.08, GBP: 0.85, CHF: 0.95 };
const local: {
  app?: App;
  currency: string;
  answer?: (request: Request) => Promise<Response>;
} = { currency: 'EUR' };
const money = (cents: number, currency: string) =>
  new Intl.NumberFormat('fr-FR', { style: 'currency', currency }).format(
    (cents / 100) * (RATES[currency] ?? 1),
  );

const $ = <T extends HTMLElement>(id: string) => document.getElementById(id) as T;
const escape = (text: unknown) =>
  String(text).replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`);
const later = (fn: () => void) => setTimeout(fn, state.latency);
const hostOf = (url: string) => new URL(url).hostname.split('.')[0];

function spawn(
  name: string,
  fronds: string[],
  remotes: Record<string, string>,
): Promise<void> {
  const worker = new Worker('process.worker.js');
  const process: Process = { worker, alive: true, fronds };
  processes.set(name, process);
  const mine = generation;

  return new Promise((resolve, reject) => {
    worker.onmessage = ({ data }) => {
      if (mine !== generation) return;
      if (data.type === 'booted') resolve();
      if (data.type === 'failed') reject(new Error(data.error));
      if (data.type === 'send') route(name, data);
      if (data.type === 'reply') returned(data);
      if (data.type === 'answer') answers.get(data.id)?.(data);
    };
    worker.onerror = (event) => reject(new Error(event.message));
    worker.postMessage({
      type: 'boot',
      fronds,
      remotes,
      timeoutMs: state.timeoutMs,
      platform: state.platform,
      client: state.client,
    });
  });
}

function route(
  origin: string,
  { id, url, body }: { id: number; url: string; body: string },
) {
  if (url.startsWith('client://')) {
    toClient(origin, id, body);

    return;
  }
  const to = hostOf(url)!;
  const entry: Entry = {
    from: origin,
    to,
    method: JSON.parse(body).method,
    outcome: 'en route',
    sent: performance.now(),
  };
  entries.push(entry);
  flash(to);
  if (state.lose > 0 && entry.method !== 'rpc.discover') {
    state.lose--;
    entry.outcome = 'perdu en route';
    render();

    return;
  }
  later(() => {
    const target = processes.get(to!);
    if (target?.alive) {
      const net = ++nextNet;
      pending.set(net, { origin, id, entry });
      target.worker.postMessage({ type: 'rpc', id: net, url, body });

      return;
    }
    if (state.silent) {
      entry.outcome = 'pas de réponse';
      render();

      return;
    }
    later(() => {
      entry.outcome = 'connexion refusée';
      entry.ms = performance.now() - entry.sent;
      processes.get(origin)?.worker.postMessage({ type: 'refused', id });
      render();
    });
  });
  render();
}

function toClient(origin: string, id: number, body: string) {
  const entry: Entry = {
    from: origin,
    to: 'navigateur',
    method: JSON.parse(body).method,
    outcome: 'en route',
    sent: performance.now(),
  };
  entries.push(entry);
  flash('preferences');
  later(async () => {
    const response = await local.answer!(
      new Request('http://navigateur/_fougere/call', {
        method: 'POST',
        body,
        headers: { 'content-type': 'application/json' },
      }),
    );
    const reply = {
      type: 'reply',
      id,
      status: response.status,
      body: await response.text(),
    };
    later(() => {
      entry.outcome = 'répondu';
      entry.ms = performance.now() - entry.sent;
      processes.get(origin)?.worker.postMessage(reply);
      render();
    });
  });
  render();
}

function returned({ id, status, body }: { id: number; status: number; body: string }) {
  const leg = pending.get(id);
  if (!leg) return;
  pending.delete(id);
  later(() => {
    leg.entry.outcome = 'répondu';
    leg.entry.ms = performance.now() - leg.entry.sent;
    processes
      .get(leg.origin)
      ?.worker.postMessage({ type: 'reply', id: leg.id, status, body });
    render();
  });
}

async function boot() {
  generation++;
  for (const { worker } of processes.values()) worker.terminate();
  processes.clear();
  pending.clear();
  entries = [];
  $('result').innerHTML = '<p class="quiet">Démarrage…</p>';
  const placed = SPLITTABLE.filter((frond) => state.split[frond]);
  const local = SPLITTABLE.filter((frond) => !state.split[frond]);
  const started = performance.now();
  try {
    await Promise.all([
      ...placed.map((frond) => spawn(frond, [frond], {})),
      spawn('app', ['cart', ...local, ...(state.client ? [] : ['preferences'])], {
        ...Object.fromEntries(placed.map((frond) => [frond, URLS[frond]])),
        ...(state.client ? { preferences: 'client://web' } : {}),
      }),
    ]);
    $('result').innerHTML =
      `<p class="quiet">${processes.size} process démarré${processes.size > 1 ? 's' : ''} en ${Math.round(performance.now() - started)} ms. Appelez <code>cart.checkout()</code>.</p>`;
  } catch (error) {
    $('result').innerHTML =
      `<p class="refused"><b>Démarrage refusé</b><br>${escape((error as Error).message)}</p>`;
  }
  render();
}

async function call() {
  const app = processes.get('app');
  if (!app) return;
  entries = [];
  const button = $<HTMLButtonElement>('call');
  button.disabled = true;
  $('result').innerHTML = '<p class="quiet">Appel en cours…</p>';
  const id = ++nextCall;
  const started = performance.now();
  const data = await new Promise<any>((resolve) => {
    answers.set(id, resolve);
    app.worker.postMessage({ type: 'call', id });
  });
  answers.delete(id);
  const ms = Math.round(performance.now() - started);
  button.disabled = false;
  $('result').innerHTML = data.refused
    ? `<p class="figure refused">${escape(data.refused.code)}</p><p>${escape(data.refused.message)}</p>${data.refused.cause ? `<p class="quiet">${escape(data.refused.cause)}</p>` : ''}<p class="quiet">après ${ms} ms</p>`
    : `<p class="figure">${escape(data.answer.items)} articles · ${escape(money(data.answer.cents, data.answer.currency))}</p><p class="quiet">réponse en ${ms} ms, ${entries.length} message${entries.length > 1 ? 's' : ''} sur le réseau</p>`;
  render();
}

function toggle(name: string) {
  const process = processes.get(name);
  if (!process) return;
  if (process.alive) {
    process.worker.terminate();
    process.alive = false;
    render();

    return;
  }
  spawn(name, process.fronds, {}).then(render, render);
  render();
}

function flash(to: string) {
  const edge = document.querySelector(`[data-edge="${to}"]`);
  edge?.classList.remove('hot');
  void (edge as SVGElement | null)?.getBoundingClientRect();
  edge?.classList.add('hot');
}

function config() {
  const lines = SPLITTABLE.map((frond) => {
    const line = `${frond}: { url: '${URLS[frond]}', fronds: ['${frond}'] },`;

    return `<div class="line${state.split[frond] ? ' on' : ''}"><button class="switch" data-split="${frond}" aria-pressed="${state.split[frond]}" aria-label="Faire tourner ${frond} dans son propre process"></button><code>${state.split[frond] ? '' : '// '}${escape(line)}</code></div>`;
  }).join('');
  const platform = `<div class="line top${state.platform ? ' on' : ''}"><button class="switch" data-platform aria-pressed="${state.platform}" aria-label="Embarquer la règle de l’exploitant"></button><code>${state.platform ? '' : '// '}platform: [retryReads()],</code></div>`;
  const browser = `<div class="line on"><span class="fixed" aria-hidden="true"></span><code>navigateur: { url: 'client://web', fronds: ['preferences'] },</code></div>`;
  $('config').innerHTML =
    `<code>export default defineFougere({</code>${platform}<code class="indent">processes: {</code>${lines}${browser}<code class="indent">},</code><code>});</code>`;
}

function picture() {
  const svg = $('picture');
  const W = svg.clientWidth;
  const H = svg.clientHeight;
  const wide = W > 520;
  const top = H - 96;
  const appBox = wide
    ? { x: 8, y: 8, w: W * 0.52, h: top - 16 }
    : { x: 8, y: 8, w: W - 16, h: top * 0.42 };
  const chip = (x: number, y: number, label: string, kind: string) =>
    `<g class="chip ${kind}"><rect x="${x - 58}" y="${y - 20}" width="116" height="40" rx="8"/><text x="${x}" y="${y + 5}">${label}</text></g>`;
  const cart = wide ? { x: appBox.x + 80, y: top / 2 } : { x: W / 2, y: appBox.y + 46 };
  const slots: Record<Frond, { x: number; y: number }> = wide
    ? { pricing: { y: top * 0.28, x: 0 }, catalog: { y: top * 0.72, x: 0 } }
    : { pricing: { x: W * 0.27, y: 0 }, catalog: { x: W * 0.73, y: 0 } };
  let boxes = `<rect class="process" x="${appBox.x}" y="${appBox.y}" width="${appBox.w}" height="${appBox.h}" rx="14"/><text class="name" x="${appBox.x + 14}" y="${appBox.y + 24}">app</text>`;
  let edges = '';
  let chips = chip(cart.x, cart.y, 'cart', 'caller');
  for (const frond of SPLITTABLE) {
    const split = state.split[frond];
    const process = processes.get(frond);
    const dead = split && process && !process.alive;
    const at = wide
      ? { x: split ? W * 0.8 : appBox.x + appBox.w - 76, y: slots[frond].y }
      : { x: slots[frond].x, y: split ? top * 0.8 : appBox.y + appBox.h - 34 };
    if (split) {
      const box = wide
        ? { x: W * 0.62, y: at.y - 56, w: W * 0.38 - 8, h: 112 }
        : { x: at.x - W * 0.23, y: top * 0.58, w: W * 0.46 - 8, h: top * 0.42 - 8 };
      boxes += `<g class="remote${dead ? ' dead' : ''}"><rect class="process" x="${box.x}" y="${box.y}" width="${box.w}" height="${box.h}" rx="14"/><text class="name" x="${box.x + 14}" y="${box.y + 24}">${frond}${dead ? ' · arrêté' : ''}</text></g>`;
    }
    const label = !split
      ? 'appel de fonction'
      : dead
        ? 'personne'
        : wide
          ? `${state.latency * 2} ms aller-retour`
          : `${state.latency * 2} ms`;
    const mid = wide
      ? { x: (cart.x + at.x) / 2, y: (cart.y + at.y) / 2 }
      : { x: (cart.x + at.x) / 2 + (at.x < cart.x ? -18 : 18), y: (cart.y + at.y) / 2 };
    edges += `<g class="edge${split ? ' wire' : ''}${dead ? ' dead' : ''}" data-edge="${frond}"><path d="M${cart.x} ${cart.y} L${at.x} ${at.y}"/><text x="${mid.x}" y="${mid.y - 8}">${label}</text></g>`;
    chips += chip(at.x, at.y, frond, dead ? 'gone' : 'callee');
  }
  const band = `<g class="browser"><rect class="process" x="8" y="${top + 8}" width="${W - 16}" height="80" rx="14"/><text class="name" x="22" y="${top + 32}">navigateur · cet onglet</text><text class="name" x="${W - 22}" y="${top + 32}" text-anchor="end">${state.client ? 'lignes dans localStorage' : 'aucun canal client'}</text></g>`;
  const prefs = state.client
    ? { x: W / 2, y: top + 56 }
    : wide
      ? { x: appBox.x + appBox.w - 76, y: top * 0.5 }
      : { x: W / 2, y: appBox.y + appBox.h - 34 };
  const prefsLabel = state.client ? 'client://' : 'appel de fonction';
  edges += `<g class="edge${state.client ? ' wire client' : ''}" data-edge="preferences"><path d="M${cart.x} ${cart.y} L${prefs.x} ${prefs.y}"/><text x="${(cart.x + prefs.x) / 2 + 30}" y="${(cart.y + prefs.y) / 2}">${prefsLabel}</text></g>`;
  chips += chip(prefs.x, prefs.y, 'preferences', state.client ? 'local' : 'callee');
  svg.innerHTML = boxes + band + edges + chips;
}

function controls() {
  $('processes').innerHTML =
    SPLITTABLE.filter((frond) => state.split[frond])
      .map((frond) => {
        const alive = processes.get(frond)?.alive;

        return `<button class="ghost" data-process="${frond}">${alive ? 'Arrêter' : 'Démarrer'} ${frond}</button>`;
      })
      .join('') ||
    '<span class="quiet">Toutes les fronds tournent dans l’app : rien à arrêter.</span>';
}

function log() {
  $('log').innerHTML = entries.length
    ? entries
        .map(
          (entry, index) =>
            `<tr><td>${index + 1}</td><td>${escape(entry.from)} → ${escape(entry.to)}</td><td><code>${escape(entry.method)}</code></td><td class="${entry.outcome === 'répondu' ? '' : 'refused'}">${escape(entry.outcome)}</td><td class="num">${entry.ms === undefined ? '' : Math.round(entry.ms)}</td></tr>`,
        )
        .join('')
    : '<tr><td colspan="5" class="quiet">Rien n’a traversé. Chaque appel est resté un appel de fonction dans un seul process.</td></tr>';
}

function render() {
  if (state.lose === 0) $('lose').textContent = 'Perdre le prochain message';
  config();
  picture();
  controls();
  log();
}

document.addEventListener('click', (event) => {
  const target = (event.target as HTMLElement).closest('button');
  if (!target) return;
  if (target.dataset.split) {
    const frond = target.dataset.split as Frond;
    state.split[frond] = !state.split[frond];
    void boot();
  }
  if (target.dataset.platform !== undefined) {
    state.platform = !state.platform;
    void boot();
  }
  if (target.id === 'client-transport') {
    state.client = !state.client;
    target.setAttribute('aria-pressed', String(state.client));
    void boot().then(() => preference('current'));
  }
  if (target.id === 'lose') {
    state.lose++;
    $('lose').textContent = `Perdre le prochain message (${state.lose} en attente)`;
  }
  if (target.dataset.process) void toggle(target.dataset.process);
  if (target.id === 'call') void call();
});
$<HTMLInputElement>('latency').addEventListener('input', (event) => {
  state.latency = Number((event.target as HTMLInputElement).value);
  $('latency-value').textContent = `${state.latency} ms`;
  picture();
});
$<HTMLInputElement>('timeout').addEventListener('change', (event) => {
  state.timeoutMs = Math.max(
    100,
    Number((event.target as HTMLInputElement).value) || 1000,
  );
  void boot();
});
for (const radio of document.querySelectorAll<HTMLInputElement>('input[name="dead"]')) {
  radio.addEventListener('change', () => {
    state.silent = radio.value === 'silent' ? radio.checked : !radio.checked;
  });
}
$('code').innerHTML = Object.entries(__SOURCES__)
  .map(
    ([file, source]) =>
      `<figure><figcaption>${escape(file)}</figcaption><pre><code>${escape(source)}</code></pre></figure>`,
  )
  .join('');
function onServer(
  op: string,
  params: Record<string, string>,
): Promise<{ currency: string }> {
  const app = processes.get('app')!;
  const id = ++nextCall;

  return new Promise((resolve, reject) => {
    answers.set(id, (data) => {
      answers.delete(id);
      if (data.refused) reject(new Error(data.refused.message));
      else resolve(data.answer);
    });
    app.worker.postMessage({ type: 'call', id, address: 'preference', op, params });
  });
}

async function preference(op: string, params: Record<string, string> = {}) {
  const started = performance.now();
  const answer = state.client
    ? ((await createLocalRunner(local.app!)(
        { address: 'preference', op },
        Invocation.from({ params }),
      )) as { currency: string })
    : await onServer(op, params);
  local.currency = answer.currency;
  const ms = (performance.now() - started).toFixed(1);
  const keys = Object.keys(localStorage).filter((key) => key.startsWith('fougere:'));
  $('prefs-note').textContent = state.client
    ? `Dans l’onglet. ${op} en ${ms} ms, 0 message sur le réseau. Dans localStorage : ${keys.join(', ') || 'rien encore'}.`
    : `Revenue dans l’app, sur le serveur. ${op} en ${ms} ms. Ses lignes sont dans la source du serveur (la mémoire ici, SQL en vrai) : une seule devise pour tous les utilisateurs.`;
  $<HTMLSelectElement>('currency').value = local.currency;
}

async function bootLocal() {
  const started = performance.now();
  try {
    local.app = await createApp({
      fronds: [fronds.preferences],
      storageFactory: localStorageSource,
    });
    local.answer = receive(createLocalRunner(local.app), { allowUnsigned: true });
    $('prefs-boot').textContent =
      `Démarrée dans la page en ${(performance.now() - started).toFixed(1)} ms.`;
    await preference('current');
  } catch (error) {
    $('prefs-note').textContent = `Démarrage refusé : ${(error as Error).message}`;
  }
}

$<HTMLSelectElement>('currency').addEventListener('change', async (event) => {
  await preference('choose', { currency: (event.target as HTMLSelectElement).value });
  if (document.querySelector('#result .figure:not(.refused)')) void call();
});

new ResizeObserver(picture).observe($('picture'));
void bootLocal()
  .then(boot)
  .then(() => preference('current'));
