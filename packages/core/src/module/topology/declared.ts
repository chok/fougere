import type { FrondDescriptor } from '../../descriptor/FrondDescriptor.js';
import { Fronds } from '../../descriptor/Fronds.js';
import type { DeclaredEdge } from '../../wire/topology/DeclaredEdge.js';
import type { DeclaredFrond } from '../../wire/topology/DeclaredFrond.js';
import type { DeclaredTopology } from '../../wire/topology/DeclaredTopology.js';

interface Declaring {
  fronds: readonly FrondDescriptor[];
  remotes: Readonly<Record<string, string>>;
}

/** Read from the config and the scan, never from a call, so nothing has to answer for it. */
export function declaredTopologyOf({ fronds, remotes }: Declaring): DeclaredTopology {
  const declaredFronds = Fronds.list(fronds, remotes).withoutExtensions();

  return { fronds: placements(declaredFronds, remotes), edges: crossings(declaredFronds) };
}

function placements(fronds: Fronds, remotes: Readonly<Record<string, string>>): DeclaredFrond[] {
  const localFronds = fronds
    .filter((frond) => frond.handlers.length > 0 && !frond.isRemote())
    .map((frond) => ({ frond: frond.name, placement: 'local' as const }));

  const remote = Object.entries(remotes)
    .map(([frond, address]) => ({ frond, placement: 'remote' as const, at: hostOf(address) }));

  return [...localFronds, ...remote];
}

function crossings(fronds: Fronds): DeclaredEdge[] {
  const found = new Map<string, DeclaredEdge>();

  for (const frond of fronds) {
    const announced = [...frond.announcedEvents(), ...frond.awaitedEvents()];
    const called = frond.handlers.flatMap((handler) => frond.reachedBy(handler.deps));
    const hearing = fronds.filter((one) => announced.some((event) => one.heardEvents().includes(event)));

    for (const other of [...called, ...hearing]) {
      if (other.name === frond.name) continue;
      const events = [...new Set(announced.filter((event) => other.heardEvents().includes(event)))].sort();
      found.set(`${frond.name} ${other.name}`, { from: frond.name, to: other.name, ...(events.length > 0 && { events }) });
    }
  }

  return [...found.values()];
}

function hostOf(address: string): string {
  try {
    const url = new URL(address);

    return `${url.protocol}//${url.host}`;
  } catch {
    return address;
  }
}
