/** What the filters of a list ask: a text looked for, or one value among some. */
export type ListFilter =
  | { kind: 'search'; name: string; label: string }
  | { kind: 'select'; name: string; label: string; options: (string | number)[] }
  | { kind: 'boolean'; name: string; label: string }
  | { kind: 'reference'; name: string; label: string; to: string };
