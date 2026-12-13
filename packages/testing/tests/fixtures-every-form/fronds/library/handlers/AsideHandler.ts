/** Where another handler's op is sent by `frond.config.ts`. */
export default class AsideHandler {
  async sendNote(input: { to: string; tone?: 'kind' | 'dry'; lines: string[] }): Promise<string> { return input.to; }
  async answered(): Promise<string> { return 'aside'; }
}
