/**
 * The container key of a port with a subject, spelled as the type is written.
 * Ex: `subjectKeyOf('Repository', 'Post')` → `Repository<Post>`.
 *
 * Documented: [ports](https://fougere.dev/docs/concepts/port).
 */
export function subjectKeyOf(port: string, ...subjects: readonly string[]): string {
  return `${port}<${subjects.join(', ')}>`;
}

/** The subjects behind a key of that port — `['CanBook', 'Verdict']` — or `undefined` when it is not one. */
export function subjectsOf(key: string, port: string): string[] | undefined {
  const [type, ...subjects] = partsOf(key) ?? [];

  return type === port ? subjects : undefined;
}

/** The port of a key and its subjects — `['Emit', 'CanBook', 'Verdict']` — or `undefined` when it has none. */
export function partsOf(key: string): [string, ...string[]] | undefined {
  const [, port, inside] = /^([\w$]+)<(.*)>$/s.exec(key) ?? [];

  return port === undefined ? undefined : [port, ...topLevel(inside!)];
}

function topLevel(inside: string): string[] {
  const parts: string[] = [];
  let depth = 0;
  let start = 0;
  for (let at = 0; at < inside.length; at++) {
    const char = inside[at];
    if (char === '<' || char === '[') depth++;
    else if (char === '>' || char === ']') depth--;
    else if (char === ',' && depth === 0) {
      parts.push(inside.slice(start, at).trim());
      start = at + 1;
    }
  }
  parts.push(inside.slice(start).trim());

  return parts.filter(Boolean);
}
