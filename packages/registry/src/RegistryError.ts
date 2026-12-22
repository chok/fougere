import { FougereError } from '@fougere/error';

/** A name a registry does not answer, or answers twice. */
export class RegistryError extends FougereError {
  static override readonly errorName: string = 'RegistryError';

  override readonly code = 'registry-refused';
}
