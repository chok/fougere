/** Whose rows an entity reads: its own, or for a view those of the entity it is cut from. */
export function anchorOf<T extends object>(entity: T): T {
  const { derivation, anchored } = entity as {
    derivation?: { anchor: T };
    anchored?: boolean;
  };

  return derivation && !anchored ? derivation.anchor : entity;
}
