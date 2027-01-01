/** A loader of webpack and Turbopack: an entity is addressed by its name, which a minifier shortens. */
export default function entityName(source: string): string {
  const name = /^export default class (\w+)/m.exec(source)?.[1];

  return name === undefined
    ? source
    : `${source}\nObject.defineProperty(${name}, 'name', { value: '${name}' });\n`;
}
