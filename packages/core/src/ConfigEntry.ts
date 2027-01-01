import { RegistryError, type Registry } from '@fougere/registry';
import { dotted, JsonSchemaValidator, type Format } from '@fougere/schema';
import { BootError } from './BootError.js';

/**
 * One entry of `fougere.config.ts`, by its path: what it names is found and what it says is judged, or the boot stops there.
 * Ex: `new ConfigEntry('sources.main')`.
 */
export class ConfigEntry {
  private static readonly FILE = 'fougere.config.ts';

  constructor(private readonly path: string) {}

  /** What a registry answers under the name written here. */
  named<Answer>(registry: Registry<Answer>, name: string): Answer {
    try {
      return registry.resolve(name);
    } catch (cause) {
      if (cause instanceof RegistryError)
        this.refuse('config-name-unknown', cause.message);
      throw cause;
    }
  }

  /** Refuses a value its format does not admit, naming the key. */
  judge(value: unknown, format: Format<any>): void {
    const refusal = JsonSchemaValidator.for(format.schema).refusalOf(value, [this.path]);
    if (refusal)
      new ConfigEntry(dotted(refusal.path)).refuse('config-invalid', refusal.message);
  }

  refuse(code: string, message: string, cause?: unknown): never {
    throw new BootError({
      code,
      subject: this.path,
      message,
      filePath: ConfigEntry.FILE,
      ...(cause !== undefined && { cause }),
    });
  }
}
