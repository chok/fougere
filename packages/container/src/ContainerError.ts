import { FougereError } from '@fougere/error';

/** A dependency that cannot be built, or is registered twice. */
export class ContainerError extends FougereError {
  static override readonly errorName: string = 'ContainerError';

  static override readonly code = 'container-refused';
}
