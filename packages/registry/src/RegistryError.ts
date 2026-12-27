import { FougereError } from '@fougere/error';

export class RegistryError extends FougereError {
  static override readonly code = 'REGISTRY_REFUSED';
}
