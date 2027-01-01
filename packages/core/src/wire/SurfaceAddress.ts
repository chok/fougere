/** An address on a surface as one process asks another for it, ex: `public:post` — one a receiver does not know, it refuses. */
export class SurfaceAddress {
  static write(address: string, surface: string | undefined): string {
    return surface === undefined ? address : `${surface}:${address}`;
  }

  static read(written: string): { address: string; surface?: string } {
    const colon = written.indexOf(':');

    return colon < 0
      ? { address: written }
      : { surface: written.slice(0, colon), address: written.slice(colon + 1) };
  }
}
