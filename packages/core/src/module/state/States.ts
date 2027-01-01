import { Registry } from '@fougere/registry';
import { ConfigEntry } from '../../ConfigEntry.js';
import type { FrondDescriptor } from '../../descriptor/FrondDescriptor.js';
import type { StateKeeper } from './StateKeeper.js';

/** One name of `state:`, its keeper resolved and what it is told judged. */
export interface DeclaredState {
  name: string;
  type: string;
  options: unknown;
  keeper: StateKeeper;
}

class StateRegistry extends Registry<StateKeeper> {
  /** The fronds the keepers `state:` names keep their rows in — each brought once, however many names share it. */
  frondsOf(declared: readonly DeclaredState[]): FrondDescriptor[] {
    return [...new Set(declared.map((one) => one.keeper))].flatMap(
      (keeper) => keeper.fronds ?? [],
    );
  }

  /** Every name `state:` declares — one way to keep each, registered, and told what its format admits. */
  declared(state: Record<string, object> = {}): DeclaredState[] {
    return Object.entries(state).map(([name, entry]) => {
      const written = new ConfigEntry(`state.${name}`);
      const types = Object.keys(entry);
      if (types.length !== 1) {
        written.refuse(
          'state-keeper-not-one',
          `It names ${types.length} ways to keep it — name one: ${this.names.join(', ') || 'none, import @fougere/state-cookie'}.`,
        );
      }
      const [type] = types as [string];
      const keeper = written.named(this, type);
      const options = (entry as Record<string, unknown>)[type];
      new ConfigEntry(`state.${name}.${type}`).judge(options, keeper.format);

      return { name, type, options, keeper };
    });
  }
}

/**
 * The ways a caller's state can be kept, by name.
 * Ex: `cookie`, from `@fougere/state-cookie`.
 */
export const States = new StateRegistry(
  'state keeper',
  'import the package that keeps it, @fougere/state-cookie for `cookie`',
);
