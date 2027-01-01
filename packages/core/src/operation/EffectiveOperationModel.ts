import { Conventions } from '../config/Conventions.js';
import { Collectors } from '../descriptor/Collectors.js';
import type { FrondDescriptor } from '../descriptor/FrondDescriptor.js';
import { Fronds } from '../descriptor/Fronds.js';
import type { HandlerEntry } from '../descriptor/HandlerEntry.js';
import { OperationOverrides } from '../descriptor/OperationOverrides.js';
import type { Diagnostic } from '../diagnostic.js';
import type { EffectiveOperation } from './EffectiveOperation.js';
import type { EffectiveOperationOptions } from './EffectiveOperationOptions.js';
import { HandlerContracts } from './HandlerContracts.js';
import { OperationResolution, type ResolutionContext } from './OperationResolution.js';
import { Splittability } from './Splittability.js';

/** What every operation of the app is once its source and its config have spoken, keeping each handler's identity from the scan. */
export class EffectiveOperationModel {
  /** What the scan and the resolution found. */
  readonly diagnostics: readonly Diagnostic[];

  /** What the resolution found alone. */
  readonly resolutionDiagnostics: readonly Diagnostic[];

  private readonly byHandler = new Map<HandlerEntry, Map<string, EffectiveOperation>>();

  constructor(
    fronds: Fronds,
    {
      diagnostics: scanned = [],
      protocols = {},
      conventions = new Conventions(),
    }: EffectiveOperationOptions = {},
  ) {
    const diagnostics = scanned.filter(({ code }) => code === 'input-contract-ambiguous');
    const schemas = new Map(
      fronds.flatMap((frond) =>
        frond.entities.map((entity) => [entity.name, entity.entityClass] as const),
      ),
    );

    for (const frond of fronds) {
      const collectors = new Collectors(frond);
      diagnostics.push(...new OperationOverrides(frond).refusals());
      for (const handler of frond.handlers) {
        this.resolve({
          frond,
          handler,
          collectors,
          schemas,
          protocols: Object.keys(protocols),
          conventions,
          diagnostics,
        });
      }
    }
    diagnostics.push(...this.misplaced(fronds));

    this.resolutionDiagnostics = this.once(diagnostics);
    this.diagnostics = this.once([...scanned, ...this.resolutionDiagnostics]);
  }

  /** Resolves it from descriptors, without starting the application. */
  static fromDescriptors(
    fronds: readonly FrondDescriptor[],
    options: EffectiveOperationOptions = {},
  ): EffectiveOperationModel {
    return new EffectiveOperationModel(Fronds.list(fronds, options.remotes), options);
  }

  get operations(): EffectiveOperation[] {
    return [...this.byHandler.values()].flatMap((operations) => [...operations.values()]);
  }

  forHandler(handler: HandlerEntry): Map<string, EffectiveOperation> {
    return this.byHandler.get(handler) ?? new Map();
  }

  private resolve(context: ResolutionContext): void {
    const { frond, handler, collectors, diagnostics } = context;
    const declared = new HandlerContracts(frond, handler, collectors);
    const contracts = declared.resolve();
    diagnostics.push(
      ...declared.driftedBindings(),
      ...declared.withoutMethod(contracts.keys()),
    );

    const operations = [...contracts]
      .map(([name, contract]) =>
        new OperationResolution(context, name, contract).resolve(),
      )
      .filter((operation) => operation !== undefined);
    this.byHandler.set(
      handler,
      new Map(operations.map((operation) => [operation.name, operation])),
    );
  }

  /** What reaches another frond without a facade: a warning while both run here, a refusal once a process stands between them. */
  private misplaced(fronds: Fronds): Diagnostic[] {
    return new Splittability(fronds).violations().map((misplaced) => {
      const isAcrossProcesses =
        fronds.isRemote(misplaced.frond) || fronds.isRemote(misplaced.dependsOn.frond);

      return isAcrossProcesses && misplaced.code === 'cross-frond-dependency'
        ? { ...misplaced, severity: 'blocking' as const }
        : misplaced;
    });
  }

  private once(diagnostics: readonly Diagnostic[]): Diagnostic[] {
    const keys = diagnostics.map(({ code, filePath, subject, message }) =>
      [code, filePath, subject, message].join('\0'),
    );

    return diagnostics.filter((_, at) => keys.indexOf(keys[at]!) === at);
  }
}
