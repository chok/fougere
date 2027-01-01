/**
 * What an extension answers under a path of its own, in every host the app runs in.
 * Ex: the pages of `@fougere/admin` under `/admin`, the sign-in of `@fougere/auth-better` under `/auth`.
 *
 * Documented: [lifecycle](https://fougere.dev/docs/run/lifecycle).
 */
export interface Mount<Application = any> {
  path(app: Application): string;
  /** `state` is what the caller's session says of them; `undefined` leaves the request to the others. */
  answer(
    app: Application,
    request: Request,
    state: () => Promise<Record<string, unknown>>,
  ): Promise<Response | undefined>;
}
