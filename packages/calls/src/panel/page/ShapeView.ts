import type { ShapeFrond, ShapeLink, ShapeReport } from '../../shape/AppShape.js';
import { html, Markup } from './html.js';

/** The fronds and what goes between them, the same picture in one process or in five. */
export class ShapeView {
  private readonly picked: ShapeFrond | undefined;

  constructor(
    private readonly shape: ShapeReport | undefined,
    picked?: string,
  ) {
    this.picked = shape?.fronds.find(({ name }) => name === picked) ?? shape?.fronds[0];
  }

  render(): Markup {
    if (!this.shape || !this.picked)
      return html`<p class="empty">This process hosts no frond.</p>`;
    const { width, height, fronds, links } = this.shape;

    return html`<div class="shape-view"><div class="both">
      <div class="shape"><svg viewBox="0 0 ${width} ${height}" style="max-width:${width * 1.15}px">
        <defs><marker id="tip" viewBox="0 0 8 8" refX="7" refY="4" markerWidth="7" markerHeight="7" markerUnits="userSpaceOnUse" orient="auto"><path d="M 0 0 L 8 4 L 0 8 z"/></marker></defs>
        ${links.map((link) => this.line(link, this.picked!))}${fronds.map((frond) => this.box(frond))}
      </svg></div>
      ${this.separation(this.picked, links)}
    </div></div>`;
  }

  private line(
    { from, to, path, label, calls, refused, events, isRemote }: ShapeLink,
    picked: ShapeFrond,
  ): Markup {
    const busiest = Math.max(1, ...this.shape!.links.map((link) => link.calls));
    const summary =
      [
        calls && this.count(calls, 'call'),
        refused && `${refused} refused`,
        events.join(', '),
      ]
        .filter(Boolean)
        .join(' · ') || 'no call yet';
    const classes = [
      'edge',
      isRemote ? 'away' : 'near',
      !calls && events.length === 0 && 'dead',
      [from, to].includes(picked.name) && 'on',
    ]
      .filter(Boolean)
      .join(' ');

    return html`<path class="${classes}" d="${path}" stroke-width="${1.5 + Math.sqrt(calls / busiest) * 2.5}" marker-end="url(#tip)"/>
      <text class="sub ${refused > 0 && 'bad'}" x="${label.x}" y="${label.y - 8}" text-anchor="middle">${summary}</text>`;
  }

  private box(frond: ShapeFrond): Markup {
    const [left, top] = [frond.x - frond.width / 2, frond.y - frond.height / 2];

    return html`<a class="pick" href="#shape/${frond.name}">
      <rect class="node ${frond.at ? 'away' : 'here'} ${frond === this.picked && 'on'}" x="${left}" y="${top}" width="${frond.width}" height="${frond.height}" rx="9"/>
      <text x="${left + 14}" y="${frond.y - 4}">${frond.name}</text>
      <text class="sub" x="${left + 14}" y="${frond.y + 14}">${frond.at ? frond.at.split('://').pop() : 'in this process'}</text></a>`;
  }

  /** What moving a frond changes: the calls it puts on the network, what stops it, the line that does it. */
  private separation(
    { name, at, operations, separation }: ShapeFrond,
    links: readonly ShapeLink[],
  ): Markup {
    const { obstacles, config, command } = separation;

    return html`<section class="separation">
      <h2>${name} <span class="soft">${at ? `runs at ${at}` : 'runs in this process'} · ${this.count(operations, 'operation')}</span></h2>
      <dl><dt>called by</dt><dd>${this.neighbours(
        links.filter(({ to }) => to === name),
        'from',
      )}</dd><dt>calls</dt><dd>${this.neighbours(
        links.filter(({ from }) => from === name),
        'to',
      )}</dd></dl>
      <h3>${at ? 'If it came back into this process' : 'If it ran in a process of its own'}</h3>${this.cost(separation, at !== undefined)}
      ${!at && html`<h3>What stops it</h3>${obstacles.length > 0 ? html`<ul>${obstacles.map((one) => html`<li class="failed">${one}</li>`)}</ul>` : html`<p>Nothing. Its code does not change.</p>`}`}
      <h3>The line that does it <span class="soft">fougere.config.ts</span></h3><pre class="mono">${config}</pre><p class="soft">then <code>${command}</code></p>
    </section>`;
  }

  private neighbours(links: readonly ShapeLink[], side: 'from' | 'to'): Markup {
    if (links.length === 0) return html`<span class="soft">nobody</span>`;

    return html`${links.map((link, index) => html`${index > 0 && ', '}${link[side]} <span class="soft">${link.calls || link.events.join(', ') || 'no call yet'}</span>`)}`;
  }

  private cost({ costs, free }: ShapeFrond['separation'], isAway: boolean): Markup {
    if (costs.length === 0) {
      return free > 0
        ? html`<p>Nothing: none of the ${this.count(free, 'operation')} called so far crosses its border.</p>`
        : html`<p class="soft">Nothing was called yet. Use the app, and each operation shows here what it would cost.</p>`;
    }

    return html`<table><thead><tr><th>operation</th><th class="num">seen</th><th class="num">calls over the network, each time</th></tr></thead><tbody>
      ${costs.map(({ operation, runs, perRun }) => html`<tr><td class="lead">${operation}</td><td class="num soft">${runs}</td><td class="num">${isAway ? '−' : '+'}${perRun}</td></tr>`)}
      </tbody></table>${free > 0 && html`<p class="soft">${this.count(free, 'other operation')} would not change.</p>`}`;
  }

  private count(count: number, word: string): string {
    return `${count} ${word}${count === 1 ? '' : 's'}`;
  }
}
