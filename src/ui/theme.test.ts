/// <reference types="node" />
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';

// Lu depuis le disque : Vitest ne charge pas le contenu des fichiers CSS.
const css = readFileSync(resolve(process.cwd(), 'src/ui/theme.css'), 'utf8');

/** Variables --jm-* d'un bloc CSS. */
function readTokens(block: string): Record<string, string> {
  const tokens: Record<string, string> = {};
  for (const [, name, value] of block.matchAll(/--jm-([\w-]+):\s*(#[0-9a-f]{6})\s*;/gi)) {
    if (name && value) tokens[name] = value;
  }
  return tokens;
}

const darkStart = css.indexOf('@media (prefers-color-scheme: dark)');
const light = readTokens(css.slice(0, darkStart));
const dark = readTokens(css.slice(darkStart, css.indexOf('@theme')));

/** Luminance relative WCAG 2 d'une couleur #rrggbb. */
function luminance(hex: string): number {
  const channels = [1, 3, 5].map((start) => parseInt(hex.slice(start, start + 2), 16) / 255);
  const [r = 0, g = 0, b = 0] = channels.map((c) =>
    c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4,
  );
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}

function contrast(a: string, b: string): number {
  const [high, low] = [luminance(a), luminance(b)].sort((x, y) => y - x);
  return ((high ?? 0) + 0.05) / ((low ?? 0) + 0.05);
}

/** Paires texte / fond réellement utilisées par les composants. */
const PAIRS: [text: string, background: string][] = [
  ['ink', 'page'],
  ['ink', 'surface'],
  ['ink', 'surface-muted'],
  ['ink-muted', 'page'],
  ['ink-muted', 'surface'],
  ['on-primary', 'primary'],
  ['on-danger', 'danger'],
  ['danger', 'surface'],
  ['success', 'surface'],
  ['success', 'page'],
  ['warning', 'surface'],
  ['warning', 'surface-muted'],
  ['warning', 'page'],
  ['page', 'ink'],
  ['on-accent', 'accent'],
];

describe('thème neutre', () => {
  it('définit les mêmes variables en clair et en sombre', () => {
    expect(Object.keys(light).length).toBeGreaterThanOrEqual(12);
    expect(Object.keys(dark).sort()).toEqual(Object.keys(light).sort());
  });

  it.each([
    ['clair', light],
    ['sombre', dark],
  ])('mode %s : contraste texte/fond ≥ 4,5:1', (_mode, tokens) => {
    for (const [text, background] of PAIRS) {
      const ratio = contrast(tokens[text] ?? '', tokens[background] ?? '');
      expect(ratio, `${text} sur ${background}`).toBeGreaterThanOrEqual(4.5);
    }
  });

  it('chaque couleur Tailwind du thème pointe sur une variable --jm-* (aucune couleur en dur)', () => {
    const inlineTheme = css.slice(css.indexOf('@theme inline'));
    const colors = [...inlineTheme.matchAll(/--color-([\w-]+):\s*([^;]+);/g)];
    expect(colors.length).toBe(Object.keys(light).length);
    for (const [, name, value] of colors) {
      expect(value).toBe(`var(--jm-${name})`);
    }
    // Les couleurs par défaut de Tailwind sont retirées.
    expect(css).toMatch(/--color-\*:\s*initial/);
  });
});
