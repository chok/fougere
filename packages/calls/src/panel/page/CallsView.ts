import type { CallRecord } from '@fougere/core';
import { CallDetail } from './CallDetail.js';
import { CallTree } from './CallTree.js';
import { Duration } from './Duration.js';
import { html, type Markup } from './html.js';
import type { PanelState } from './PanelState.js';

const FILTERS = ['all', 'slow', 'refused', 'failed', 'outside'] as const;

type Filter = (typeof FILTERS)[number];

/** The calls made from outside, and beside them what the one picked set off. */
export class CallsView {
  constructor(
    private readonly state: PanelState,
    private readonly filter: string = 'all',
    private readonly picked?: number,
  ) {}

  private static clock(at: number): string {
    return new Date(at).toTimeString().slice(0, 8);
  }

  render(): Markup {
    const call =
      this.picked === undefined ? undefined : this.state.calls.get(this.picked);

    return html`<div class="calls ${call && 'picked'}">
      <section class="list">${this.filters()}${this.filter === 'outside' ? this.outside() : this.list()}</section>
      ${call && new CallDetail(this.state, new CallTree(this.state, call), `#calls/${this.filter}`).render()}
    </div>`;
  }

  private filters(): Markup {
    const counts: Partial<Record<Filter, number>> = {
      refused: this.callsIn('refused').length,
      failed: this.callsIn('failed').length,
      outside: this.state.lines.filter(
        ({ call, level }) => call === undefined && level === 'error',
      ).length,
    };
    const tone = (filter: Filter) => (filter === 'refused' ? 'refused' : 'failed');

    return html`<div class="filters">${FILTERS.map(
      (filter) =>
        html`<a href="#calls/${filter}" ${filter === this.filter && html`aria-current="true"`}>${filter === 'outside' ? 'outside a call' : filter}${
          counts[filter] ? html` <b class="${tone(filter)}">${counts[filter]}</b>` : ''
        }</a>`,
    )}</div>`;
  }

  private callsIn(filter: string): CallRecord[] {
    const roots = this.state.roots();
    if (filter === 'slow')
      return roots
        .filter(({ ms }) => new Duration(ms).isSlow())
        .sort((one, other) => other.ms! - one.ms!);

    return filter === 'all' ? roots : roots.filter(({ status }) => status === filter);
  }

  private list(): Markup {
    const calls = this.callsIn(this.filter);
    if (this.state.calls.size === 0)
      return html`<p class="empty">No call yet. Use the app, and each one shows here.</p>`;
    if (calls.length === 0) return html`<p class="empty">No ${this.filter} call.</p>`;
    const longest = Math.max(...calls.map(({ ms }) => ms ?? 0));

    return html`${calls.map((call) => this.row(call, longest))}`;
  }

  private row(call: CallRecord, longest: number): Markup {
    const took = new Duration(call.ms);

    return html`<a class="row" href="#calls/${this.filter}/${call.id}" ${call.id === this.picked && html`aria-current="true"`}>
      <time class="mono">${CallsView.clock(call.startedAt)}</time>
      <span><strong>${call.address}.${call.operation}${call.surface && html` <span class="soft">${call.surface}</span>`}</strong><small class="${call.status}">${this.outcome(call)}</small></span>
      <span class="num">${took.text()}</span><span>${took.bar(longest)}</span>
    </a>`;
  }

  /** Why it ended badly, or what it took to end well. */
  private outcome(call: CallRecord): string {
    const { status, refusal } = call;
    if (status === 'running') return 'running…';
    if (refusal)
      return `${status} · ${refusal.fields?.map(({ path }) => path).join(', ') ?? (status === 'failed' ? `${refusal.code}: ${refusal.message}` : refusal.message)}`;

    const { calls, statements } = new CallTree(this.state, call).counts();
    const counts = [
      calls > 0 && `${calls} call${calls > 1 ? 's' : ''}`,
      statements > 0 && `${statements} quer${statements > 1 ? 'ies' : 'y'}`,
    ].filter(Boolean);

    return (
      [...(call.route === 'remote' ? ['in another process'] : []), ...counts].join(
        ' · ',
      ) || 'ok'
    );
  }

  /** What was written and asked for by nobody's call: the start, a timer. */
  private outside(): Markup {
    const entries = [
      ...this.state.lines
        .filter(({ call, level }) => call === undefined && level !== 'debug')
        .map((line) => ({ at: line.at, view: CallDetail.line(line, 0) })),
      ...this.state.statements
        .filter(({ call }) => call === undefined)
        .map((statement) => ({
          at: statement.at,
          view: CallDetail.statements([statement], 0),
        })),
    ].sort((one, other) => other.at - one.at);

    return entries.length === 0
      ? html`<p class="empty">Nothing was written or read outside a call.</p>`
      : html`<div class="tree" style="padding:0 20px">${entries.slice(0, 400).map(({ at, view }) => html`<div class="dated"><time class="mono soft">${CallsView.clock(at)}</time>${view}</div>`)}</div>`;
  }
}
