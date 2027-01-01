export interface FougereViteOptions {
  /** Extra packages the boot loads at runtime, added to the defaults. */
  external?: string[];
  /** Set false to keep the host's own minifier. */
  keepClassNames?: boolean;
  /** Extra identifiers to reserve, for entities that do not live under `fronds/`. */
  reserved?: string[];
  /** Where the fronds are, when they sit elsewhere than `Project.around` finds. */
  root?: string;
  /** Set false when the host serves the call envelope itself. */
  serve?: boolean;
}
