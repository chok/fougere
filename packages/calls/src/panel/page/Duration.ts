import { html, type Markup } from './html.js';

/** How long something took, in figures and as a bar beside the others. */
export class Duration {
  /** From here a person starts to wait. */
  static readonly SLOW_MS = 100;

  private static readonly BAR_PX = 64;

  constructor(private readonly ms: number | undefined) {}

  isSlow(): boolean {
    return (this.ms ?? 0) >= Duration.SLOW_MS;
  }

  text(): string {
    if (this.ms === undefined) return '';

    return `${this.ms < 1 ? Number(this.ms.toFixed(2)) : this.ms < 100 ? Number(this.ms.toFixed(1)) : Math.round(this.ms)} ms`;
  }

  /** Against the longest it is shown with, among calls that take no time a bar saying nothing. */
  bar(longest = 0): Markup | undefined {
    const width = Math.round(
      ((this.ms ?? 0) / Math.max(longest, Duration.SLOW_MS)) * Duration.BAR_PX,
    );

    return width < 2
      ? undefined
      : html`<span class="meter ${this.isSlow() && 'slow'}" style="width:${width}px"></span>`;
  }
}
