export default abstract class Notifier {
  abstract send(to: string): Promise<void>;
}
