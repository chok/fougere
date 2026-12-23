/** A name as a command line writes it.
 * Ex: `loadTest` → `load-test`. */
export function kebabOf(name: string): string {
  return name.replace(/[A-Z]/g, (letter) => `-${letter.toLowerCase()}`).replace(/^-/, '');
}
