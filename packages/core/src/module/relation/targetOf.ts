/** A row as the ones naming it are told of it: `user#ada`. */
export function targetOf(entity: string, key: unknown): string {
  return `${entity}#${String(key)}`;
}
