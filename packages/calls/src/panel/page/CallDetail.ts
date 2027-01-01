import type { CallRecord } from '@fougere/core';
import type { Line } from '../../ring/LineRing.js';
import type { Statement } from '../../ring/StatementRing.js';
import type { CallTree } from './CallTree.js';
import { Duration } from './Duration.js';
import { html, type Markup } from './html.js';
import type { PanelState } from './PanelState.js';

/** One call: how it ended, how long it took and for what, and all it set off. */
export class CallDetail {
  constructor(
    private readonly state: PanelState,
    private readonly tree: CallTree,
    private readonly back: string,
  ) {}

  render(): Markup {
    const { call } = this.tree;
    const served = this.state.operation(call);

    return html`<section class="detail">
      <a class="close" href="${this.back}" aria-label="Close">×</a>
      <h2>${call.address}.${call.operation}<span class="${call.status}">${call.status}</span></h2>
      <p>${this.figures()}</p>
      ${served?.description && html`<p>${served.description}</p>`}
      ${served && html`<p class="mono soft">${served.file}</p>`}
      ${this.reason()}
      <div class="tree">${this.nodes(this.tree, 0)}</div>
      ${this.reach()}
    </section>`;
  }

  /** One line the app wrote. */
  static line({ level, message, args }: Line, depth: number): Markup {
    const tone = level === 'error' ? 'failed' : level === 'warn' ? 'refused' : '';

    return html`<div class="node line" style="--depth:${depth}"><span class="${tone}">${message}<i>${args.join(' ')}</i></span></div>`;
  }

  /** One statement, or the same one several times. */
  static statements(statements: readonly Statement[], depth: number): Markup {
    const [{ verb, subject, sql }] = statements as [Statement];
    const total = statements.reduce((sum, { ms }) => sum + ms, 0);

    return html`<div class="node statement" style="--depth:${depth}" title="${sql}">
      <span class="mono">${verb} ${subject}${statements.length > 1 && html`<i>× ${statements.length} identical</i>`}${statements.some(({ failed }) => failed) && html`<i class="failed">failed</i>`}</span>
      <span class="num">${new Duration(total).text()}</span><span></span></div>`;
  }

  private figures(): Markup {
    const { call } = this.tree;
    const { calls, statements } = this.tree.counts();
    const own = calls + statements > 0 ? this.tree.ownMs() : undefined;
    const facts = [
      own !== undefined && `${new Duration(own).text()} its own`,
      call.door && `from ${call.door}`,
      call.caller && `asked by ${call.caller}`,
      call.route === 'remote' && 'answered by another process',
    ].filter(Boolean);

    return html`<b>${call.ms === undefined ? 'still running' : new Duration(call.ms).text()}</b>${facts.map((fact) => ` · ${fact}`)}`;
  }

  private reason(): Markup | undefined {
    const { status, refusal } = this.tree.call;
    if (!refusal) return undefined;

    return html`<div class="reason ${status}"><b>${refusal.code}</b> ${!refusal.fields && refusal.message}
      ${refusal.fields && html`<dl>${refusal.fields.map(({ path, message }) => html`<dt class="mono">${path}</dt><dd>${message}</dd>`)}</dl>`}
      ${refusal.at && html`<p><code>${refusal.at}</code></p>`}
      ${status === 'failed' && html`<p class="soft">Its caller was told #${refusal.trackingId}, and nothing more.</p>`}</div>`;
  }

  /** A call that set nothing off says whether it even began. */
  private reach(): Markup | undefined {
    const { call, nodes } = this.tree;
    if (nodes.length > 0) return undefined;
    if (call.refusal?.fields)
      return html`<p class="soft">It never reached the handler.</p>`;

    return call.route === 'remote'
      ? html`<p class="soft">What it did there is in the panel of that process, and in <code>fougere logs</code>.</p>`
      : undefined;
  }

  private nodes(tree: CallTree, depth: number): Markup[] {
    return tree.nodes.map((node) => {
      if (node.kind === 'statement') return CallDetail.statements(node.statements, depth);
      if (node.kind === 'line') return CallDetail.line(node.line, depth);

      return html`${this.call(node.tree, depth)}${this.nodes(node.tree, depth + 1)}`;
    });
  }

  private call(tree: CallTree, depth: number): Markup {
    const { call } = tree;
    const took = new Duration(call.ms);
    const own = new Duration(tree.ownMs());

    return html`<div class="node call" style="--depth:${depth}">
      <span><a href="${this.back}/${call.id}">${call.address}.${call.operation}</a>${this.notes(call)}${own.isSlow() && html`<i class="slow">${own.text()} its own</i>`}</span>
      <span class="num">${call.ms === undefined ? 'running' : took.text()}</span><span>${took.bar(this.tree.call.ms)}</span></div>`;
  }

  private notes(call: CallRecord): Markup[] {
    const listensTo = this.state.operation(call)?.listensTo;

    return [
      ...(call.isAnnounced
        ? [html`<i>announced${listensTo && ` by ${listensTo}`}</i>`]
        : []),
      ...(call.route === 'remote' ? [html`<i>in another process</i>`] : []),
      ...(call.refusal
        ? [html`<i class="${call.status}">${call.status} · ${call.refusal.message}</i>`]
        : []),
    ];
  }
}
