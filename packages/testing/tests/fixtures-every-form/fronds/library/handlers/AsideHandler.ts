/** Where another handler's op is sent by `frond.config.ts`. */
export default class AsideHandler {
  async sendNote(input: {
    to: string;
    tone?: 'kind' | 'dry';
    lines: string[];
  }): Promise<string> {
    return input.to;
  }
  async listSorted(
    sort: 'date' | 'title',
    only: string[],
    page?: 1 | 2,
  ): Promise<string> {
    return `${sort} ${only.join()} ${page ?? 1}`;
  }
  async countNotes(): Promise<{ notes: number; last?: { to: string; at: Date } }> {
    return { notes: 0 };
  }
  async answered(): Promise<string> {
    return 'aside';
  }
}
