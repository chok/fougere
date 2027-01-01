import type { ServedOperation } from '../../ServedModel.js';
import { html, type Markup } from './html.js';
import type { PanelState } from './PanelState.js';

/** What the app serves, called or not: what each operation is for, and where it answers. */
export class ServedView {
  constructor(private readonly state: PanelState) {}

  render(): Markup {
    if (this.state.served.length === 0)
      return html`<p class="empty">This process has no frond.</p>`;

    return html`<div class="served">${this.state.served.map(
      ({ name, at, operations }) => html`
      <h2>${name}<span class="soft">${at ? `at ${at}` : 'in this process'}</span></h2>
      <table>${operations.map((operation) => this.row(operation))}</table>`,
    )}</div>`;
  }

  private row({
    name,
    description,
    kind,
    listensTo,
    output,
    routes,
    ...operation
  }: ServedOperation): Markup {
    return html`<tr>
      <td><strong>${name}</strong><span class="soft">${description}</span></td>
      <td>${listensTo ? 'listener' : kind}</td>
      <td>${this.takes(operation)} → ${output ?? 'nothing'}</td>
      <td>${listensTo ? html`<span class="soft">when ${listensTo} is announced</span>` : routes.map((route) => html`<code>${route}</code><br>`)}</td>
    </tr>`;
  }

  private takes({ parameters }: Pick<ServedOperation, 'parameters'>): string {
    return `(${parameters.map(({ name, type, isOptional }) => `${name}${isOptional ? '?' : ''}${type ? `: ${type}` : ''}`).join(', ')})`;
  }
}
