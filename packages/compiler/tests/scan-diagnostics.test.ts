/**
 * « Il n'y a rien » et « je n'ai pas pu regarder » sont deux réponses différentes.
 *
 * Le scan les rendait identiques : `readdir(...).catch(() => [])` et
 * `catch { return map; }`. Une frond dont `services/` est illisible était donc
 * servie comme une frond sans presenter — par la façade, par la carte d'identité,
 * par tout lecteur en aval. Aucun d'eux ne pouvait faire la différence.
 *
 * C'est la condition de toute règle portant sur une ABSENCE : elle n'est ferme que
 * si l'analyse atteste sa complétude. Sans ça, un contrôle dérivé annonce
 * « 0 problème » précisément quand il n'a rien lu.
 *
 * Le déclencheur ici est un `services` qui est un FICHIER : `readdir` rend
 * `ENOTDIR`, jamais `ENOENT`. Déterministe et portable, là où un `chmod 000`
 * dépend de l'utilisateur qui lance les tests.
 */
import { describe, it, expect } from 'vitest';
import { join } from 'node:path';
import { scanProject } from '../src/index.js';

const blind = join(import.meta.dirname, 'fixtures-scan-blind');
const blindHeritage = join(import.meta.dirname, 'fixtures-heritage-blind');

describe("le scan dit ce qu'il n'a pas pu faire", () => {
  it("un mot de vocabulary/ enregistré au lieu d'être décrit est refusé, car il manquerait une fois construit", async () => {
    const { diagnostics } = await scanProject(
      join(import.meta.dirname, 'fixtures-term-empty'),
    );

    expect(diagnostics).toMatchObject([
      { severity: 'blocking', code: 'term-empty', subject: 'shelfmark' },
    ]);
  });

  it('un dossier de convention illisible est rapporté, pas confondu avec un dossier vide', async () => {
    const { fronds, diagnostics } = await scanProject(blind);

    // La frond est servie quand même : refuser le boot échangerait une app
    // partielle contre aucune app.
    expect(fronds.map((f) => f.name)).toEqual(['press']);
    expect(fronds[0].presenters).toEqual([]);

    // Mais l'absence est maintenant qualifiée.
    const found = diagnostics.find((d) => d.code === 'directory-unreadable');
    expect(found, 'aucun diagnostic pour un services/ illisible').toBeDefined();
    expect(found!.severity).toBe('blocking');
    expect(found!.filePath).toContain('services');
    expect((found!.cause as NodeJS.ErrnoException).code).toBe('ENOTDIR');
  });

  it('un dossier absent reste le cas ordinaire, et ne dit rien', async () => {
    // `fixtures-heritage-blind` n'a ni services/, ni seeds/ —
    // la convention, pas un défaut. Un diagnostic ici serait du bruit, et le bruit
    // est ce qui fait qu'on cesse de lire le boot.
    const { fronds, diagnostics } = await scanProject(blindHeritage);

    expect(fronds[0].presenters).toEqual([]);
    expect(diagnostics).toEqual([]);
  });

  it('une classe de base exportée par son NOM est résolue, et son op est servie', async () => {
    const { fronds, diagnostics } = await scanProject(blindHeritage);

    // `BaseReporting` est exportée par son nom, pas en `default`. La passe d'héritage
    // cherchait la classe par défaut du fichier, n'en trouvait pas, et `weekly` manquait
    // à la façade — avec un avertissement pour le dire. Le checker résout le symbole quel
    // que soit son mode d'export, donc l'op est là et il n'y a plus rien à avertir.
    const ops = [...fronds[0].handlers[0].operations.keys()];
    expect(ops).toContain('ping');
    expect(ops).toContain('weekly');

    expect(diagnostics.find((d) => d.code === 'heritage-unresolved')).toBeUndefined();
  });

  it('une exécution ne conserve pas les constats de la précédente', async () => {
    await scanProject(blind);
    const { diagnostics } = await scanProject(blindHeritage);

    expect(diagnostics).toEqual([]);
  });

  /** What a scan finds is its own: a word of one project was said of the one scanned beside it. */
  it('keeps two scans running at once apart', async () => {
    const [worded, plain] = await Promise.all(
      ['fixtures-conventions', 'fixtures-refusals'].map((name) =>
        scanProject(join(import.meta.dirname, name)),
      ),
    );

    expect(worded!.vocabulary?.length).toBe(
      (await scanProject(join(import.meta.dirname, 'fixtures-conventions'))).vocabulary
        ?.length,
    );
    expect(plain!.vocabulary).toBeUndefined();
  }, 30_000);
});
