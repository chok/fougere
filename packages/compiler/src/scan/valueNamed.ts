import type ts from '@typescript/typescript6';
import { loadOnce } from './run.js';

interface Origin {
  name: string;
  filePath: string;
  /** The value is what the function of this name answered. */
  called?: true;
}

const origins = new WeakMap<object, Origin>();

/** The value a declaration exports, loaded from the file that declares it — its `.js` where that file is a `.d.ts`. */
export async function valueNamed(symbol: ts.Symbol): Promise<unknown> {
  const file = symbol.declarations?.[0]?.getSourceFile().fileName;
  if (!file) return undefined;

  const filePath = file.replace(/\.d\.([cm]?)ts$/, '.$1js');
  const module = await loadOnce(filePath).catch(() => undefined);
  const value = module?.[symbol.name]
    ?? Object.values(module ?? {}).find((one) => typeof one === 'function' && one.name === symbol.name);
  if (value !== null && (typeof value === 'object' || typeof value === 'function')) origins.set(value, { name: symbol.name, filePath });

  return value;
}

/** Says where a type written as a value comes from: the function or the constant of its name. */
export function writtenBy(type: object, symbol: ts.Symbol): void {
  const filePath = symbol.declarations?.[0]?.getSourceFile().fileName;
  if (filePath) origins.set(type, { name: symbol.name, filePath, called: true });
}

/** The name and the file a value was read under. */
export const originOf = (value: object): Origin | undefined => origins.get(value);
