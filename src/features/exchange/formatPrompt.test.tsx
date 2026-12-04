import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { EXCHANGE_VERSION } from '../../data/exchangeSchemas';
import { MOVEMENT_TYPES, MUSCLES } from '../../data/schemas';
import { ToastProvider } from '../../ui/ToastProvider';
import { FORMAT_PROMPT } from './formatPrompt';
import { parseImportText } from './importJson';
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

describe('Prompt de format pour Claude (US41)', () => {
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

  it('son exemple est un fichier que l’import accepte', () => {
    const example = FORMAT_PROMPT.slice(
      FORMAT_PROMPT.indexOf('{', FORMAT_PROMPT.indexOf('EXEMPLE')),
    );
    expect(parseImportText(example).ok).toBe(true);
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

  it('copie refusée : le dit', async () => {
    const user = userEvent.setup();
    vi.spyOn(navigator.clipboard, 'writeText').mockRejectedValueOnce(new Error('Refus'));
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
