/**
 * No family of a package may depend on a family that depends back — unless this file
 * says so, and says why.
 *
 * `.dependency-cruiser.cjs` states in its header why it carries NO cycle rule: it runs
 * on TS <7 while the root is TS 7, so it cannot tell an `import type` from a runtime
 * import, and 30 of its MODULE-level cycles are pairs TypeScript erases. This asks a
 * different question — a cycle between two DIRECTORIES of one `src/` — and the erasure
 * does not settle it: a family cycle is about PLACEMENT, and a type it erases still says
 * a thing sits in the wrong family. Measured 2026-09-01, when core went from three such
 * cycles to none: all three were type-only, and each was one misplaced thing rather than
 * two tangled families — `RouteKind` reached through `DispatchTransition`, and three functions
 * taking an `App` sat on the wire. A guard blind to those would have watched it happen.
 *
 * So both are reported; `(type-only)` marks the ones the emitted JS does not contain.
 *
 * It reads PAIRS, and that is its ceiling: the same commit read as a graph is ONE
 * strongly connected component of eight directories out of ten, held by eight erased
 * edges — three of which sufficed. Three pairs and one eight-way tangle are the same
 * event seen at two resolutions, and this file only reaches the first. It exists because
 * the tool that reads the second is not published; when it is, delete this.
 */
import { readdirSync, readFileSync, statSync } from 'node:fs';
import path from 'node:path';

/** A cycle this repo has WEIGHED and keeps. Anything else fails the check. */
const STATED = new Map([
  [
    'packages/schema field↔validator',
    'Type-only from the validator: a judge names the field it judges, and a field calls its ' +
      'judge at construction, which is what keeps an invalid field from existing.',
  ],
  [
    'packages/schema axis↔field',
    'Type-only both ways: an axis reads the field it qualifies, and a field names the axes ' +
      'it carries. Mutual by definition — neither can be named without the other. What an axis ' +
      'WRITES on a field is not in it: `FougereFieldAxes` sits at the root, outside the layering.',
  ],
  [
    'packages/core extension↔operation',
    'Type-only from the extension: a protocol says where an operation answers ' +
      '(`ProtocolType.answersAt`), and the operation model asks each protocol.',
  ],
  [
    'packages/core boot↔config',
    'Type-only from the config: `platform:` lists what a process carries, and what it carries is ' +
      'an `Extension`, whose type names the `App` it rises on. The boot reads the config; the config ' +
      'only names the type of the values it holds, the way `fronds:` names a descriptor.',
  ],
]);

/** A directory under `module/` is a family of its own: two modules reading each other is the cycle that matters. */
const familyOf = (rel: string): string => {
  const [first, second, ...rest] = rel.split(path.sep);
  if (first === 'module' && second !== undefined && rest.length > 0)
    return `module/${second}`;

  return second === undefined ? '(root)' : first!;
};

function tsFiles(dir: string, out: string[] = []): string[] {
  for (const entry of readdirSync(dir)) {
    const p = path.join(dir, entry);
    if (statSync(p).isDirectory()) {
      if (entry !== 'node_modules' && entry !== 'dist') tsFiles(p, out);
    } else if (entry.endsWith('.ts') && !entry.endsWith('.d.ts')) out.push(p);
  }

  return out;
}

/**
 * What one file names of another: the `from` of an import or export, and the module a
 * `declare module '…'` augments. The second has no `from`, so it was invisible here while
 * being exactly what this guard is for — `axis/lifecycle/Lifecycle.ts` declaring the member
 * it writes on a field reaches `field/` and imports nothing from it.
 */
const REACHES = /(?:from|declare\s+module)\s+'(\.[^']*)'/g;

const augments = (line: string): boolean => /^\s*declare\s+module\b/.test(line);

/** Erased by tsc: `import type {…}`, or every specifier prefixed with `type`. */
function typeOnly(line: string): boolean {
  if (/^\s*(import|export)\s+type\b/.test(line)) return true;
  const braces = line.match(/\{([^}]*)\}/);
  const members = braces
    ? braces[1]!
        .split(',')
        .map((s) => s.trim())
        .filter(Boolean)
    : [];

  return members.length > 0 && members.every((m) => m.startsWith('type '));
}

/** One directory reaching another, and whether the emitted JS carries it. */
interface Edge {
  from: string;
  to: string;
  value: boolean;
}

function edgesOf(pkg: string): Map<string, Edge[]> {
  const root = path.join(pkg, 'src');
  const edges = new Map<string, Edge[]>();
  for (const file of tsFiles(root)) {
    const rel = path.relative(root, file);
    const text = readFileSync(file, 'utf8')
      .replace(/\/\*[\s\S]*?\*\//g, '')
      .replace(/\/\/.*/g, '');
    for (const m of text.matchAll(REACHES)) {
      // The WHOLE line, because `declare module` opens it and `from` sits in the middle of one.
      const ends = text.indexOf('\n', m.index);
      const line = text.slice(
        text.lastIndexOf('\n', m.index) + 1,
        ends === -1 ? text.length : ends,
      );
      if (!/^\s*(import|export|declare)\b/.test(line)) continue; // a string, not a declaration
      const target = path.relative(
        root,
        path.resolve(path.dirname(file), m[1]!.replace(/\.js$/, '.ts')),
      );
      const [a, b] = [familyOf(rel), familyOf(target)];
      if (a === b) continue;
      const key = `${a} ${b}`;
      const found = edges.get(key) ?? [];
      edges.set(key, found);
      // An augmentation emits nothing, whatever its specifiers say.
      found.push({ from: rel, to: target, value: !augments(line) && !typeOnly(line) });
    }
  }

  return edges;
}

const packages = readdirSync('packages', { withFileTypes: true })
  .filter((d) => d.isDirectory())
  .flatMap((d) => {
    const here = path.join('packages', d.name);
    if (statSync(path.join(here, 'src'), { throwIfNoEntry: false })?.isDirectory())
      return [here];

    return readdirSync(here, { withFileTypes: true })
      .filter(
        (c) =>
          c.isDirectory() &&
          statSync(path.join(here, c.name, 'src'), {
            throwIfNoEntry: false,
          })?.isDirectory(),
      )
      .map((c) => path.join(here, c.name));
  });

let unstated = 0;
let stated = 0;

for (const pkg of packages) {
  const edges = edgesOf(pkg);
  const seen = new Set<string>();

  for (const key of edges.keys()) {
    const [a, b] = key.split(' ');
    if (a === '(root)' || b === '(root)') continue; // the root is outside the layering

    const back = edges.get(`${b} ${a}`);
    const forth = edges.get(key);
    if (!back || !forth) continue;

    const pair = [a, b].sort();
    const id = `${pkg} ${pair[0]}↔${pair[1]}`;
    if (seen.has(id)) continue;
    seen.add(id);

    if (STATED.has(id)) {
      stated++;
      continue;
    }

    unstated++;
    const erased = !forth.some((edge) => edge.value) || !back.some((edge) => edge.value);
    const thin = forth.length <= back.length ? forth : back;
    console.error(
      `\n✗ ${id} — ${forth.length}/${back.length} edges${erased ? ' (type-only)' : ''}`,
    );
    console.error('  the thin side is what moves:');
    for (const edge of thin)
      console.error(`    ${edge.from} → ${edge.to}${edge.value ? '' : '  (type-only)'}`);
  }
}

if (unstated > 0) {
  console.error(
    `\n${unstated} unstated cycle(s). Move the thin side — a function, a type — to where it belongs,\n` +
      'or state the cycle in tools/cycle-check.ts with the reason it is not a defect.',
  );
  process.exit(1);
}

console.log(
  `no unstated cycle between families — ${packages.length} packages, ${stated} stated and kept`,
);
