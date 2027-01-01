import type { ShapeReport } from '../../shape/AppShape.js';
import type { PanelEvents } from '../PanelSource.js';
import { CallsView } from './CallsView.js';
import { html, type Markup } from './html.js';
import { PanelState } from './PanelState.js';
import { ServedView } from './ServedView.js';
import { ShapeView } from './ShapeView.js';

/** The page: what the app sends, drawn under the tab the address names. Ex: `#calls/failed/12`. */
export class Page {
  private static readonly TABS = ['calls', 'shape', 'served'] as const;

  private readonly state = new PanelState();

  /** What each part of the page holds, which is written again only when it changed. */
  private readonly shown = new Map<string, string>();

  private shape: ShapeReport | undefined;

  private isDrawing = false;

  constructor(
    private readonly events: Pick<EventSource, 'addEventListener'>,
    private readonly readShape: () => Promise<ShapeReport>,
  ) {}

  start(): void {
    this.on('app', (snapshot) => this.state.open(snapshot));
    this.on('call', (call) => this.state.addCall(call));
    this.on('line', (line) => this.state.addLine(line));
    this.on('statement', (statement) => this.state.addStatement(statement));
    this.on('vitals', ({ inFlight, dropped }) =>
      this.show(
        'flight',
        html`in flight <b>${inFlight}</b>${dropped > 0 && html` · <span class="failed">${dropped} dropped</span>`}`,
      ),
    );
    this.events.addEventListener('open', () =>
      this.show('live', html`<i class="dot on"></i>live`),
    );
    this.events.addEventListener('error', () =>
      this.show('live', html`<i class="dot off"></i>the app is not running`),
    );
    addEventListener('hashchange', () => {
      this.draw();
      void this.followShape();
    });
    setInterval(() => void this.followShape(), 1_000);
    this.draw();
    void this.followShape();
  }

  draw(): void {
    const [tab, ...rest] = location.hash.slice(1).split('/').map(decodeURIComponent);
    const current = Page.TABS.find((one) => one === tab) ?? 'calls';
    document.title = `${this.state.name} — Fougere`;
    this.show('name', html`${this.state.name}`);
    this.show('fronds', html`${this.state.fronds.join(', ')}`);
    this.show(
      'nav',
      html`${Page.TABS.map((one) => html`<a href="#${one}" ${one === current && html`aria-current="page"`}>${one[0]!.toUpperCase()}${one.slice(1)}</a>`)}`,
    );
    this.show('main', this.viewOf(current, rest));
  }

  private viewOf(
    tab: (typeof Page.TABS)[number],
    [first, second]: readonly string[],
  ): Markup {
    if (tab === 'shape') return new ShapeView(this.shape, first).render();
    if (tab === 'served') return new ServedView(this.state).render();

    return new CallsView(
      this.state,
      first || 'all',
      second === undefined ? undefined : Number(second),
    ).render();
  }

  private on<Name extends keyof PanelEvents>(
    name: Name,
    take: (data: PanelEvents[Name]) => void,
  ): void {
    this.events.addEventListener(name, (event) => {
      take(JSON.parse((event as MessageEvent<string>).data) as PanelEvents[Name]);
      this.drawSoon();
    });
  }

  /** Once however many events came in the same frame. */
  private drawSoon(): void {
    if (this.isDrawing) return;
    this.isDrawing = true;
    requestAnimationFrame(() => {
      this.isDrawing = false;
      this.draw();
    });
  }

  private show(id: string, markup: Markup): void {
    const text = String(markup);
    if (this.shown.get(id) === text) return;
    this.shown.set(id, text);
    const place = document.getElementById(id)!;
    const scrolls = [...place.querySelectorAll('.list, .detail')].map(
      ({ scrollTop }) => scrollTop,
    );
    place.innerHTML = text;
    for (const [index, part] of [...place.querySelectorAll('.list, .detail')].entries())
      part.scrollTop = scrolls[index] ?? 0;
  }

  /** Read while it is looked at. */
  private async followShape(): Promise<void> {
    if (!location.hash.startsWith('#shape')) return;
    this.shape = await this.readShape().catch(() => this.shape);
    this.draw();
  }
}
