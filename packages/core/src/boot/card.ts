/** What an app says about ITSELF — the `rpc.discover` answer, built from the app. */
import { Card, lowerFirst, type FieldDescriptor, type SchemaView } from '@fougere/schema';
import type { App } from './App.js';
import { servedSurfaces } from '../descriptor/surface.js';
import { factsAnnouncedBy, listens as listensToAnnouncement } from '../wire/Emit.js';
import type { BindingPlan } from '../wire/binding.js';
import { type CardOp } from '../wire/card/CardOp.js';
import type { CardParam } from '../wire/card/CardParam.js';
import { CARD_FORMAT, type IdentityCard } from '../wire/card/IdentityCard.js';

/** Serialize what the app hosts, for one audience — a page reads only what it may call. */
export function identityCardOf(app: App, surface?: string, reader: 'process' | 'page' = 'process'): IdentityCard {
  const declared = app.fronds.schemas();
  const entityNames = new Map<unknown, string>([
    ...[...declared].map(([name, schema]) => [schema, name] as const),
    ...app.fronds.flatMap((frond) => frond.entities.map((entity) => [entity.entityClass, entity.name] as const)),
  ]);

  return {
    'x-fougere-card': CARD_FORMAT,
    fronds: app.fronds.filter((frond) => !frond.fromExtension).map((frond) => {
      const servedHere = !Object.hasOwn(app.remotes, frond.name);
      const answering = frond.handlers.filter((handler) => servedHere && servedSurfaces(frond, handler).includes(surface));
      const addresses = [...new Set(answering.map((handler) => handler.address))];

      const reached = new Set<string>();
      const facades = addresses.flatMap((address) => {
        const ops = facadeOps(app, address, entityNames, declared, reached, reader, surface);

        return ops.length === 0 ? [] : [{ name: address, ops }];
      });

      return {
        name: frond.name,
        entities: frond.entities.filter((entity) => reached.has(entity.name)).map((entity) => ({
          name: entity.name,
          schema: Card.fromSchema(entity.entityClass, entity.name).descriptor,
        })),
        facades,
        /** What leaves on its own — the same list on every surface, deliberately. */
        facts: reader === 'page' ? [] : factsAnnouncedBy(frond.handlers).map((name) => {
          const entityClass = declared.get(name);

          return { name, ...(entityClass ? { schema: Card.fromSchema(entityClass, name).descriptor } : {}) };
        }),
      };
    }),
  };
}

function paramOf({ name, optional, source }: BindingPlan[number], declared: Map<string, SchemaView>): CardParam {
  const field = source.kind === 'param' && source.field ? declared.get(lowerFirst(source.field.entity))?.getFields()[source.field.name] : undefined;

  return {
    name,
    from: source.kind,
    ...(optional ? { optional } : {}),
    ...(source.kind === 'param' ? { schema: (field?.shape ?? source.shape ?? { type: 'string' }) as FieldDescriptor } : {}),
  };
}

function facadeOps(
  app: App,
  address: string,
  entityNames: Map<unknown, string>,
  declared: Map<string, SchemaView>,
  reached: Set<string>,
  reader: 'process' | 'page',
  surface?: string,
): CardOp[] {
  const effective = app.facadeFor(address, surface) && app.operationsFor(address, surface);
  if (!effective) return [];

  return [...effective].flatMap(([name, contract]): CardOp[] => {
    if (reader === 'page' && listensToAnnouncement(contract)) return [];
    const listens = contract.binding.flatMap((bound) => (bound.source.kind === 'fact' ? [bound.source.factName] : []))[0];

    for (const view of [contract.input, contract.output]) {
      const entity = entityNames.get(view);
      if (entity) reached.add(entity);
    }

    return [{
      name,
      ...(contract?.description && { description: contract.description }),
      ...(contract?.input && { input: Card.fromSchema(contract.input, entityNames.get(contract.input) ?? name).descriptor }),
      ...(contract?.output && { output: Card.fromSchema(contract.output, entityNames.get(contract.output) ?? name).descriptor }),
      ...(contract?.cardinality && { cardinality: contract.cardinality }),
      ...(contract.errors?.length ? { errors: contract.errors } : {}),
      ...(listens && { listens }),
      params: contract.binding.map((bound) => paramOf(bound, declared)),
      kind: contract.kind,
    }];
  });
}
