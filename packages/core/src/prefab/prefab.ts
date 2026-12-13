import type { PresenterViews } from './PresenterViews.js';

/** The view each computed field of a class emits, when it declares any: `{ items: [OrderItemView] }`. */
export function viewsOf(ctor: unknown): PresenterViews | undefined {
  return (ctor as { readonly __views?: PresenterViews } | undefined)?.__views;
}
