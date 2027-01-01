export type Kind = 'fronds' | 'apps';

export interface Piece {
  template: string;
  name: string;
}

/** What `fougere new` writes, whether the flags stated it or the composer built it. */
export interface Plan {
  name: string;
  fronds: Piece[];
  apps: Piece[];
}

export interface Catalog {
  fronds: readonly string[];
  apps: readonly string[];
}
