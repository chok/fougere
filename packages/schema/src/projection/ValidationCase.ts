/** An input, and whether it must be accepted. */
export interface ValidationCase {
  why: string;
  input: unknown;
  patch: boolean;
  expect: 'accept' | { reject: string };
}
