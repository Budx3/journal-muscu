import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { EXCHANGE_VERSION } from '../../data/exchangeSchemas';
import { EQUIPMENTS, MOVEMENT_TYPES, MUSCLES } from '../../data/schemas';
import { ToastProvider } from '../../ui/ToastProvider';
import { FORMAT_PROMPT } from './formatPrompt';
import { libraryFileSchema } from '../../data/exchangeSchemas';
import { movementFixture } from '../../test/dataFixtures';
import { parseImportText, planImport } from './importJson';
import { ImportSection } from './ImportSection';

/** Codes listés sur la ligne « <titre> (liste fermée) : a, b, c ». */
function listedCodes(title: string): string[] {
  const line = FORMAT_PROMPT.split('\n').find((text) =>
    text.startsWith(`${title} (liste fermée) :`),
  );
  if (line === undefined) throw new Error(`Ligne absente : ${title}`);
  return line
    .slice(line.indexOf(':') + 1)
    .split(',')
    .map((code) => code.trim());
}

/** Mouvements de public/bibliotheque-initiale.json (US43). */
function library() {
  const raw: unknown = JSON.parse(
    readFileSync(resolve(process.cwd(), 'public/bibliotheque-initiale.json'), 'utf8'),
  );
  return libraryFileSchema.parse(raw).movements;
}

describe('Prompt de format pour Claude (US41)', () => {
  it('liste la bibliothèque de départ, identique à public/bibliotheque-initiale.json', () => {
    const lines = FORMAT_PROMPT.split('\n');
    const start = lines.indexOf('BIBLIOTHÈQUE DE DÉPART (clé : nom)') + 1;
    const end = lines.indexOf('', start);
    expect(start).toBeGreaterThan(0);
    expect(lines.slice(start, end)).toEqual(
      library().map((movement) => `- ${movement.key} : ${movement.name}`),
    );
  });

  it('contient la version du format (1)', () => {
    expect(EXCHANGE_VERSION).toBe(1);
    expect(FORMAT_PROMPT).toContain('VERSION 1');
    expect(FORMAT_PROMPT).toContain('"version" : toujours 1');
  });

  it('liste les 10 codes de muscles et les 4 codes de types, identiques au schéma Zod', () => {
    expect(listedCodes('Codes de muscles')).toEqual([...MUSCLES]);
    expect(listedCodes('Codes de types')).toEqual([...MOVEMENT_TYPES]);
    expect(MUSCLES).toHaveLength(10);
    expect(MOVEMENT_TYPES).toHaveLength(4);
  });

  it('décrit le champ equipment et liste les 7 codes de matériel du schéma Zod (US45)', () => {
    expect(listedCodes('Codes de matériel')).toEqual([...EQUIPMENTS]);
    expect(FORMAT_PROMPT).toContain('"type", "equipment" }');
    expect(FORMAT_PROMPT).toContain('- "equipment" : un code de matériel.');
    // L'exemple montre le champ.
    expect(FORMAT_PROMPT).toContain('"equipment": "machine"');
  });

  it('son exemple est un fichier que l’import accepte', () => {
    const example = FORMAT_PROMPT.slice(
      FORMAT_PROMPT.indexOf('{', FORMAT_PROMPT.indexOf('EXEMPLE')),
    );
    const parsed = parseImportText(example);
    if (!parsed.ok) throw new Error(parsed.errors.join('\n'));
    // Il cite des mouvements de la bibliothèque de départ sans les déclarer : accepté une fois
    // la bibliothèque en base.
    const existing = {
      movementsByKey: new Map(
        library().map((movement) => [movement.key, movementFixture({ key: movement.key })]),
      ),
      routines: [],
      workoutStarts: new Set<string>(),
    };
    expect(planImport(parsed.value, existing).ok).toBe(true);
  });

  it('docs/format-echange.md contient exactement le même texte', () => {
    const doc = readFileSync(resolve(process.cwd(), 'docs/format-echange.md'), 'utf8');
    expect(doc.replace(/\r\n/g, '\n')).toContain(`\`\`\`text\n${FORMAT_PROMPT}\n\`\`\``);
  });

  it('le bouton met le prompt dans le presse-papiers et l’annonce', async () => {
    const user = userEvent.setup();
    // Presse-papiers simulé par user-event ; sa relecture passe par FileReader, incompatible avec
    // les Blob de Node du setup : on vérifie donc le texte écrit.
    const write = vi.spyOn(navigator.clipboard, 'writeText').mockResolvedValue(undefined);
    render(
      <ToastProvider>
        <ImportSection />
      </ToastProvider>,
    );
    await user.click(screen.getByRole('button', { name: 'Copier le prompt pour Claude' }));

    expect(write).toHaveBeenCalledWith(FORMAT_PROMPT);
    expect(await screen.findByText('Prompt de format copié')).toBeInTheDocument();
    vi.restoreAllMocks();
  });

  it('copie refusée par les deux méthodes : le dit', async () => {
    const user = userEvent.setup();
    vi.spyOn(navigator.clipboard, 'writeText').mockRejectedValueOnce(new Error('Refus'));
    Object.defineProperty(document, 'execCommand', { value: () => false, configurable: true });
    vi.spyOn(console, 'error').mockImplementation(() => {});
    render(
      <ToastProvider>
        <ImportSection />
      </ToastProvider>,
    );
    await user.click(screen.getByRole('button', { name: 'Copier le prompt pour Claude' }));
    expect(await screen.findByText('Copie impossible')).toBeInTheDocument();
    vi.restoreAllMocks();
  });
});
