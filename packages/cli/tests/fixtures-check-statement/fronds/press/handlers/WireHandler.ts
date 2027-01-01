export default class WireHandler {
  async ping(): Promise<string> {
    return 'pong';
  }
}
