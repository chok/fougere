import type { Container } from '@fougere/container';
import { directoryOf, resolveConventions, type Conventions } from '../config/Conventions.js';
import { statesPackage } from '../config/FrondEntries.js';
import type { Diagnostic } from '../diagnostic.js';
import type { FrondDescriptor } from '../descriptor/FrondDescriptor.js';
import { HOST_PORTS } from './ports.js';
import { subjectsOf } from '../wire/SubjectKey.js';

/** What a constructor asks for that nothing in its frond's scope answers. */
export function unregistered(
  container: Container,
  fronds: readonly FrondDescriptor[],
  facadeServedRemotely: (name: string) => boolean,
  conventions: Conventions = resolveConventions(),
): Diagnostic[] {
  const refused = new Map<string, Diagnostic>();
  const handlerFrond = new Map(fronds.flatMap((frond) => frond.handlers.map((handler) => [handler.name, frond.name] as const)));
  const byName = new Map(fronds.map((frond) => [frond.name, frond]));
  const extended = new Set(fronds.flatMap((frond) => (frond.extends ? [frond.extends] : [])));
  const builtBy = (frond: FrondDescriptor) => [...frond.providers, ...frond.presenters, ...frond.collectors];
  for (const frond of fronds) {
    if (extended.has(frond.name) || !container.has(`frond:${frond.name}`)) continue;
    const scope = container.resolve<Container>(`frond:${frond.name}`);
    const parent = frond.extends ? byName.get(frond.extends) : undefined;
    const declared = [...frond.handlers, ...builtBy(frond), ...(parent ? builtBy(parent) : [])];
    for (const { ctor, deps, filePath } of declared) {
      for (const missing of deps) {
        if (scope.has(missing) || HOST_PORTS.has(missing) || facadeServedRemotely(missing)) continue;
        if (refused.has(`${ctor.name}→${missing}`)) continue;
        const across = handlerFrond.get(missing);
        if (across) {
          refused.set(`${ctor.name}→${missing}`, {
            severity: 'blocking',
            code: 'handler-of-another-frond',
            frond: frond.name,
            subject: ctor.name,
            filePath,
            message: `${ctor.name} asks for ${missing}, a handler of the frond '${across}'. A handler is handed only inside its own `
              + `frond: from another one, ask for its facade — Facade<${missing}> — which validates, runs the middlewares and `
              + 'crosses a process when the frond moves.',
          });
          continue;
        }
        refused.set(`${ctor.name}→${missing}`, {
          severity: 'blocking',
          code: 'dependency-unregistered',
          frond: frond.name,
          subject: ctor.name,
          filePath,
          message: scope.declares(missing)
            ? `${ctor.name} asks for ${missing}, a port nothing in the frond '${frond.name}' realizes. `
              + (statesPackage(frond.name)
                ? `Extend it — mine: { extends: '${frond.name}' } — and write a class that extends ${missing} in fronds/mine/services/.`
                : `Write a class that extends ${missing} in ${directoryOf(frond.name, 'services', conventions)}.`)
            : `${ctor.name} asks for ${missing}, and nothing in the frond '${frond.name}' provides it. ${remedyFor(missing, frond.name, conventions)}`,
        });
      }
    }
  }

  return [...refused.values()];
}

function remedyFor(missing: string, frond: string, conventions: Conventions): string {
  const [handler] = subjectsOf(missing, 'Facade') ?? [];
  if (handler) return `No frond this process loads serves ${handler}: load the one that does, or place it in processes:.`;
  if (missing.includes('<')) return 'Check the spelling of the type it asks for.';

  return `Add a class named ${missing} in ${directoryOf(frond, 'services', conventions)}, or check the spelling.`;
}
