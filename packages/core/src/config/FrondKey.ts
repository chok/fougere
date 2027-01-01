/**
 * A key of `fronds:`: the name of a frond, or the module that brings one.
 * Ex: `shop`, `@acme/mail`, `./fronds/audit.js`.
 */
export class FrondKey {
  constructor(private readonly text: string) {}

  isModule(): boolean {
    return this.text.includes('/') || this.text.startsWith('.');
  }

  /** An installed package, whose frond then answers under that key. */
  isPackage(): boolean {
    return this.isModule() && !this.text.startsWith('.') && !this.text.startsWith('/');
  }
}
