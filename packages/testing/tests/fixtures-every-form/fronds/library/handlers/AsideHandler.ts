/** Where another handler's op is sent by `frond.config.ts`. */
export default class AsideHandler {
  async answered(): Promise<string> { return 'aside'; }
}
