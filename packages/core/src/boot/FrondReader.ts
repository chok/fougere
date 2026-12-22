import { NamedTerm } from '@fougere/schema';
import type { Logger } from '../builtin/Logger.js';
import { directoryOf, resolveConventions, type Conventions } from '../config/Conventions.js';
import type { FrondDescriptor } from '../descriptor/FrondDescriptor.js';
import { Fronds } from '../descriptor/Fronds.js';
import { refusalOf, type Diagnostic } from '../diagnostic.js';
import { EffectiveOperationModel } from '../operation/EffectiveOperationModel.js';
import type { CreateAppOptions } from './CreateAppOptions.js';
import { FrondTree } from './FrondTree.js';
import { GenericClasses } from './GenericClasses.js';
import { ServedProtocols } from './ServedProtocols.js';

export interface FrondsRead {
  fronds: Fronds;
  operationModel: EffectiveOperationModel;
}

/** What an app is made of, read before anything of it is built. */
export class FrondReader {
  private readonly conventions: Conventions;

  constructor(
    private readonly options: CreateAppOptions,
    private readonly log: Logger,
    /** The fronds the keepers of `state:` keep their rows in. */
    private readonly keeperFronds: readonly FrondDescriptor[],
  ) {
    this.conventions = resolveConventions(options.conventions);
  }

  read(): FrondsRead {
    const start = performance.now();
    const fronds = this.specialize(this.nest(this.stated()));
    this.registerVocabulary(fronds);

    const { remotes, protocols } = this.options;
    const operationModel = new EffectiveOperationModel(fronds, {
      conventions: this.conventions,
      remotes,
      protocols: new ServedProtocols(protocols).judge(fronds),
    });
    this.log.info(`read ${fronds.length} frond(s) in ${(performance.now() - start).toFixed(0)}ms`);
    this.refuse(operationModel.resolutionDiagnostics, 'unresolved operation contract(s)');

    return { fronds, operationModel };
  }

  /** The fronds this app lists, then those its extensions and its state keepers bring. */
  private stated(): Fronds {
    const { fronds, extensions = [] } = this.options;
    const brought = [...extensions.flatMap((extension) => extension?.fronds ?? []), ...this.keeperFronds];
    if (!fronds && brought.length === 0) {
      throw new Error(
        'createApp needs `fronds:`, the list of fronds this app runs. Pass one:\n'
        + '    createApp({ fronds: [blog] })\n'
        + '    createApp({ ...(await appOptionsOf(root)) })',
      );
    }

    return Fronds.copy([...(fronds ?? []), ...brought.map((frond) => ({ ...frond, fromExtension: true as const }))]);
  }

  private nest(fronds: Fronds): Fronds {
    const { under, remotes, narrowed, values } = this.options;
    const tree = new FrondTree(under, fronds, {
      remotes,
      isNarrowed: narrowed,
      conventions: this.conventions,
      isValue: (entity) => values?.sourceOf(entity) !== undefined,
    });
    this.refuse(tree.refusals, 'thing(s) the frond tree does not allow');

    return tree.apply();
  }

  private specialize(fronds: Fronds): Fronds {
    return Fronds.list(fronds.map((frond) => new GenericClasses(frond).specialized()), this.options.remotes);
  }

  private registerVocabulary(fronds: Fronds): void {
    for (const term of this.options.vocabulary ?? []) term.register();
    this.refuse(this.missingTerms(fronds), 'term(s) nothing in this process answers');
  }

  /** The terms an entity names that nothing in this process answers. */
  private missingTerms(fronds: Fronds): Diagnostic[] {
    return fronds.flatMap((frond) => frond.entities.flatMap(({ entityClass, filePath }) =>
      NamedTerm.in(entityClass).filter((term) => !term.answered()).map((term) => ({
        severity: 'blocking' as const,
        code: 'term-missing',
        frond: frond.name,
        subject: entityClass.name,
        filePath,
        message: `${entityClass.name}.${term.field} uses the ${term.kind} '${term.name}', which is not defined. `
          + `Export it from ${directoryOf(frond.name, 'vocabulary', this.conventions)}.`,
      }))));
  }

  private refuse(diagnostics: readonly Diagnostic[], what: string): void {
    const refusal = refusalOf(diagnostics, what);
    if (refusal) throw refusal;
  }
}
