/** A base a call builds. */
export function greeting(word: string) {
  return class Greeting {
    async greet(name: string): Promise<string> {
      return `${word} ${name}`;
    }
  };
}
