import type { FrondDescriptor } from '../../descriptor/FrondDescriptor.js';
import { Fronds } from '../../descriptor/Fronds.js';
import type { DeclaredEdge } from '../../wire/topology/DeclaredEdge.js';
import type { DeclaredFrond } from '../../wire/topology/DeclaredFrond.js';
import type { DeclaredTopology } from '../../wire/topology/DeclaredTopology.js';

interface Declaring {
  fronds: readonly FrondDescriptor[];
  remotes: Readonly<Record<string, string>>;
}

/** What the config and the scan say of where each frond runs and whom it reaches: nobody is called, so nothing has to answer. */
export class TopologyDeclaration {
  private readonly fronds: Fronds;

  private constructor(private readonly declaring: Declaring) {
    this.fronds = Fronds.list(declaring.fronds, declaring.remotes).withoutExtensions();
  }

  static read(declaring: Declaring): DeclaredTopology {
    const { placements, edges } = new TopologyDeclaration(declaring);

    return { fronds: placements, edges };
  }

  private get placements(): DeclaredFrond[] {
    const local = this.fronds
      .filter((frond) => frond.handlers.length > 0 && !frond.isRemote())
      .map((frond) => ({ frond: frond.name, placement: 'local' as const }));
    const remote = Object.entries(this.declaring.remotes).map(([frond, address]) => ({
      frond,
      placement: 'remote' as const,
      at: TopologyDeclaration.hostOf(address),
    }));

    return [...local, ...remote];
  }

  private get edges(): DeclaredEdge[] {
    const edges = new Map<string, DeclaredEdge>();

    for (const frond of this.fronds) {
      const announced = [...frond.announcedEvents(), ...frond.awaitedEvents()];
      const called = frond.handlers.flatMap((handler) => frond.reachedBy(handler.deps));
      const hearing = this.fronds.filter((one) =>
        announced.some((event) => one.heardEvents().includes(event)),
      );

      for (const other of [...called, ...hearing]) {
        if (other.name === frond.name) continue;
        const events = [
          ...new Set(announced.filter((event) => other.heardEvents().includes(event))),
        ].sort();
        edges.set(`${frond.name} ${other.name}`, {
          from: frond.name,
          to: other.name,
          ...(events.length > 0 && { events }),
        });
      }
    }

    return [...edges.values()];
  }

  private static hostOf(address: string): string {
    try {
      const { protocol, host } = new URL(address);

      return `${protocol}//${host}`;
    } catch {
      return address;
    }
  }
}
