import { Fronds, RelationGraph, type FrondDescriptor } from '@fougere/core';

/** An entity, what it names and what names it. */
export interface EntityNode {
  name: string;
  frond: string;
  refs: string[];
  referencedBy: string[];
}

/** Entities that belong together, and what still ties them to the others. */
export interface Domain {
  name: string;
  entities: string[];
  crossRefs: { from: string; to: string; targetCluster: string }[];
}

/** The entities of some fronds joined by their `ref()`, and the domains they fall into. */
export class EntityGraph {
  private static readonly SMALLEST = 2;

  readonly nodes: ReadonlyMap<string, EntityNode>;

  private readonly relations: RelationGraph;

  constructor(fronds: readonly FrondDescriptor[]) {
    this.relations = new RelationGraph(Fronds.list(fronds).schemas());
    this.nodes = new Map(
      fronds.flatMap((frond) =>
        frond.entities.map(({ name }) => [name, this.nodeOf(name, frond.name)] as const),
      ),
    );
  }

  /** The entities a `ref()` joins, whichever way it points. */
  joined(): Domain[] {
    return this.relations
      .components()
      .map((component) => component.filter((name) => this.nodes.has(name)))
      .filter((entities) => entities.length > 0)
      .map((entities) => this.domainOf(entities));
  }

  /** The domains to suggest: what no `ref()` joins, or one group cut around the entities that name nothing. */
  domains(): Domain[] {
    const joined = this.joined();
    const [only, ...others] = joined;
    if (!only || others.length > 0) return joined;
    if (only.entities.length <= EntityGraph.SMALLEST) return joined;

    return this.withCrossRefs(
      this.cutAtRoots(only.entities).map((entities) => this.domainOf(entities)),
    );
  }

  private nodeOf(name: string, frond: string): EntityNode {
    return {
      name,
      frond,
      refs: this.relations.edgesFrom(name).map((edge) => edge.to),
      referencedBy: this.relations.edgesTo(name).map((edge) => edge.from),
    };
  }

  /** Named after its most referenced entity. */
  private domainOf(entities: string[]): Domain {
    const [hub] = entities.toSorted(
      (one, other) =>
        this.nodes.get(other)!.referencedBy.length -
        this.nodes.get(one)!.referencedBy.length,
    );

    return { name: hub!, entities, crossRefs: [] };
  }

  /** One group per entity naming nothing, with what names it, then whatever is left. */
  private cutAtRoots(entities: readonly string[]): string[][] {
    const left = new Set(entities);
    const take = (names: readonly string[]) => names.filter((name) => left.delete(name));
    const groups = entities
      .filter((name) => this.nodes.get(name)!.refs.length === 0)
      .map((root) => [...take([root]), ...take(this.nodes.get(root)!.referencedBy)]);

    return [...groups, [...left]].filter((group) => group.length > 0);
  }

  private withCrossRefs(domains: Domain[]): Domain[] {
    const domainOf = new Map(
      domains.flatMap(({ name, entities }) =>
        entities.map((entity) => [entity, name] as const),
      ),
    );

    return domains.map((domain) => ({
      ...domain,
      crossRefs: domain.entities.flatMap((from) =>
        this.nodes
          .get(from)!
          .refs.map((to) => ({
            from,
            to,
            targetCluster: domainOf.get(to) ?? domain.name,
          }))
          .filter(({ targetCluster }) => targetCluster !== domain.name),
      ),
    }));
  }
}
