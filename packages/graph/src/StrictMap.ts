export class StrictMap<K, V> extends Map<K, V> {
  override get(key: K): V {
    const value = super.get(key);
    if (value === undefined) throw new Error(`'${String(key)}' is not in the graph.`);

    return value;
  }
}
