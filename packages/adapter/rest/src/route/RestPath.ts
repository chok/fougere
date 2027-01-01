import { BadRequestError } from '@fougere/core';

/**
 * A path REST serves, `:name` standing for any value.
 * Ex: `/api/blog/posts/:id/publish`.
 */
export class RestPath {
  readonly segments: readonly string[];

  constructor(path: string) {
    this.segments = RestPath.partsOf(path);
  }

  /** One path of several parts, whatever slashes each was stated with. */
  static join(...parts: string[]): string {
    return parts
      .flatMap(RestPath.partsOf)
      .map((segment) => `/${segment}`)
      .join('');
  }

  /** The segments of a request path, an empty one kept where it stands: `/posts//publish` is not `/posts/publish`. */
  static segmentsOf(path: string): string[] {
    const segments = path.split('/').slice(1);

    return segments.at(-1) === '' ? segments.slice(0, -1) : segments;
  }

  get parameters(): string[] {
    return this.segments.filter(RestPath.isParameter).map((segment) => segment.slice(1));
  }

  /** Two paths of one pattern answer the same requests. Ex: `/posts/:tag` and `/posts/:id`. */
  get pattern(): string {
    return this.segments
      .map((segment) => (RestPath.isParameter(segment) ? ':' : segment))
      .join('/');
  }

  /** The values a requested path gives to the parameters, or nothing when it is another path. */
  valuesIn(requested: readonly string[]): Record<string, string> | undefined {
    const isThisOne =
      requested.length === this.segments.length &&
      this.segments.every((segment, index) =>
        RestPath.isParameter(segment)
          ? requested[index] !== ''
          : segment === requested[index],
      );
    if (!isThisOne) return undefined;

    return Object.fromEntries(
      this.segments.flatMap((segment, index) =>
        RestPath.isParameter(segment)
          ? [[segment.slice(1), RestPath.decode(requested[index]!)]]
          : [],
      ),
    );
  }

  private static partsOf(path: string): string[] {
    return path.split('/').filter(Boolean);
  }

  private static isParameter(segment: string): boolean {
    return segment.startsWith(':');
  }

  private static decode(segment: string): string {
    try {
      return decodeURIComponent(segment);
    } catch (cause) {
      throw new BadRequestError(`'${segment}' is not a valid part of an address.`, {
        cause,
      });
    }
  }
}
