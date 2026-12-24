/** What the screens of a resource say otherwise than the code does; whatever is not named stays derived. */
export interface ResourceSettings {
  /** What the menu calls it. */
  label?: string;
  /** Leaves it out of the menu and of the home page, or keeps it there when it is read under another row. */
  hidden?: boolean;
  fields?: Record<string, { label?: string; hidden?: boolean }>;
  /** `confirm` is the sentence asked before the operation runs. */
  operations?: Record<string, { label?: string; confirm?: string; hidden?: boolean }>;
}
