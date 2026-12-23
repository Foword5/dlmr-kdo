import type { CSSProperties } from 'react';
import { Card, createTheme, DEFAULT_THEME, type CSSVariablesResolver, type MantineColorsTuple } from '@mantine/core';

// Palette « Prune » — voir docs/DESIGN.md. Deux jeux de valeurs : clair et sombre.
const light = {
  bg: '#F7F5F9',
  surface: '#FFFFFF',
  text: '#231B2A',
  muted: '#625A6B',
  border: '#E2DCE8',
  badge: '#C2410C',
  heart: '#D6336C',
  heartEmpty: '#D9CFE0',
  warnBg: '#FDF0DC',
  warnText: '#7A4208',
  warnBorder: '#EBC386',
};

const dark: typeof light = {
  bg: '#17131C',
  surface: '#221D29',
  text: '#ECE6F1',
  muted: '#A79FB1',
  border: '#3A3343',
  badge: '#F0803C',
  heart: '#F06595',
  heartEmpty: '#4D4458',
  warnBg: '#3A2A14',
  warnText: '#F5CB8E',
  warnBorder: '#7A5524',
};

/**
 * Couleurs à utiliser dans les composants : des variables CSS, qui suivent
 * le mode clair/sombre et la couleur de la liste affichée (voir accentVars).
 */
export const colors = {
  bg: 'var(--mantine-color-body)',
  surface: 'var(--kdo-surface)',
  text: 'var(--mantine-color-text)',
  muted: 'var(--kdo-muted)',
  border: 'var(--kdo-border)',
  /** Couleur de la liste : texte et bordures mis en avant. */
  primary: 'var(--kdo-accent-text)',
  soft: 'var(--kdo-soft)',
  softText: 'var(--kdo-soft-text)',
  badge: 'var(--kdo-badge)',
  heart: 'var(--kdo-heart)',
  heartEmpty: 'var(--kdo-heart-empty)',
  warnBg: 'var(--kdo-warn-bg)',
  warnText: 'var(--kdo-warn-text)',
  warnBorder: 'var(--kdo-warn-border)',
};

const prune: MantineColorsTuple = ['#F6F1FA', '#EEE6F4', '#DCCBE8', '#C6AAD9', '#AE88C7',
  '#8F62AC', '#6A3F86', '#57326F', '#46285A', '#341D43'];

// ---------------------------------------------------------------------------
// Couleur de liste : chacun choisit la sienne (person.color), utilisée quand
// on consulte sa liste et pour « Réservé par … ». Clés = contrainte SQL.
// f : nuance des boutons (contraste suffisant avec du texte blanc) ;
// st : nuance du texte sur fond pâle.
// ---------------------------------------------------------------------------
// Palettes ajoutées à celles de Mantine.
const EXTRA_PALETTES = {
  yellow: ['#fff9db', '#fff3bf', '#ffec99', '#ffe066', '#ffd43b', '#fcc419', '#fab005', '#e8a200', '#9a6f00', '#6b4d00'],
  brown: ['#f8f1ec', '#efe2d8', '#e0c6b2', '#d0a888', '#c38f66', '#b37a4f', '#9a6440', '#7f5234', '#654129', '#4d311f'],
  slate: ['#f1f3f5', '#e3e7eb', '#c7cfd8', '#a7b4c2', '#8b9bad', '#728499', '#5b6d82', '#47586b', '#364556', '#263240'],
} as unknown as Record<string, MantineColorsTuple>;

export const LIST_COLORS = {
  prune: { label: 'Prune', f: 6, st: 7 },
  grape: { label: 'Mauve', f: 8, st: 9 },
  violet: { label: 'Violet', f: 7, st: 9 },
  pink: { label: 'Rose', f: 7, st: 9 },
  red: { label: 'Rouge', f: 8, st: 9 },
  orange: { label: 'Orange', f: 9, st: 9 },
  // Vrai jaune : texte foncé sur les boutons (dark), texte sur fond clair plus foncé (t).
  yellow: { label: 'Jaune', f: 6, st: 9, t: 8, dark: true },
  lime: { label: 'Vert pomme', f: 9, st: 9 },
  green: { label: 'Vert', f: 8, st: 9 },
  teal: { label: 'Émeraude', f: 8, st: 9 },
  cyan: { label: 'Turquoise', f: 8, st: 9 },
  blue: { label: 'Bleu', f: 8, st: 9 },
  indigo: { label: 'Indigo', f: 7, st: 9 },
  brown: { label: 'Marron', f: 7, st: 9 },
  slate: { label: 'Ardoise', f: 7, st: 9 },
} as const;

export type ListColor = keyof typeof LIST_COLORS;

export const isListColor = (v: unknown): v is ListColor => typeof v === 'string' && v in LIST_COLORS;

export function listPalette(name: ListColor | null | undefined): MantineColorsTuple {
  return !name || name === 'prune' ? prune : EXTRA_PALETTES[name] ?? DEFAULT_THEME.colors[name];
}

function alpha(hex: string, a: number): string {
  const n = parseInt(hex.slice(1), 16);
  return `rgba(${n >> 16}, ${(n >> 8) & 255}, ${n & 255}, ${a})`;
}

/** Variables CSS d'une couleur de liste ; à poser sur un conteneur pour la limiter à celui-ci. */
export function accentVars(name: ListColor | null | undefined, scheme: 'light' | 'dark'): Record<string, string> {
  const key: ListColor = name && isListColor(name) ? name : 'prune';
  const def: { f: number; st: number; t?: number; dark?: boolean } = LIST_COLORS[key];
  const { f, st } = def;
  const c = listPalette(key);
  const v = scheme === 'dark'
    ? { accent: c[f], hover: c[Math.min(f + 1, 9)], text: c[3], soft: alpha(c[6], 0.22), softHover: alpha(c[6], 0.3), softText: c[2] }
    : { accent: c[f], hover: c[Math.min(f + 1, 9)], text: c[def.t ?? f], soft: c[1], softHover: c[2], softText: c[st] };
  const vars: Record<string, string> = {
    '--kdo-accent': v.accent,
    '--kdo-accent-text': v.text,
    '--kdo-soft': v.soft,
    '--kdo-soft-text': v.softText,
    // Texte sur un fond plein de la couleur (boutons) ; voir layout.css.
    '--kdo-on-accent': def.dark ? '#3d2c00' : '#fff',
    // Composants Mantine sans couleur explicite (boutons, onglets, focus…)
    '--mantine-primary-color-filled': v.accent,
    '--mantine-primary-color-filled-hover': v.hover,
    '--mantine-primary-color-light': v.soft,
    '--mantine-primary-color-light-hover': v.softHover,
    '--mantine-primary-color-light-color': v.softText,
  };
  // Mantine résout « pas de couleur » en « prune » : on redéfinit aussi ses variables.
  Object.assign(vars, {
    '--mantine-color-prune-filled': v.accent,
    '--mantine-color-prune-filled-hover': v.hover,
    '--mantine-color-prune-light': v.soft,
    '--mantine-color-prune-light-hover': v.softHover,
    '--mantine-color-prune-light-color': v.softText,
    '--mantine-color-prune-outline': v.text,
    '--mantine-color-prune-outline-hover': v.soft,
    '--mantine-color-prune-text': v.text,
  });
  c.forEach((shade, i) => {
    vars[`--mantine-primary-color-${i}`] = shade;
    vars[`--mantine-color-prune-${i}`] = shade;
  });
  return vars;
}

export const accentStyle = (name: ListColor | null | undefined, scheme: 'light' | 'dark') =>
  accentVars(name, scheme) as CSSProperties;

const font = "'Inter Variable', system-ui, sans-serif";

export const theme = createTheme({
  primaryColor: 'prune',
  primaryShade: 6,
  colors: {
    prune,
    // Gris du mode sombre teintés prune (champs, survols, bordures), au lieu des gris neutres de Mantine.
    dark: ['#ECE6F1', '#CFC6D8', '#A79FB1', '#7E7489', '#4D4458', '#3A3343', '#2A2431', '#221D29', '#17131C', '#100D14'],
  },
  black: light.text,
  white: '#FFFFFF',
  fontFamily: font,
  headings: {
    fontFamily: font,
    fontWeight: '700',
    sizes: {
      h1: { fontSize: '26px', lineHeight: '1.15' },
      h2: { fontSize: '19px', lineHeight: '1.15' },
      h3: { fontSize: '17px', lineHeight: '1.15' },
    },
  },
  fontSizes: { xs: '13px', sm: '15px', md: '17px', lg: '19px', xl: '26px' },
  lineHeights: { md: '1.4' },
  defaultRadius: 6,
  radius: { xs: '4px', sm: '6px', md: '6px', lg: '10px', xl: '10px' },
  components: {
    Card: Card.extend({
      defaultProps: { withBorder: true, padding: 'md', radius: 'md' },
      styles: { root: { backgroundColor: colors.surface, borderColor: colors.border } },
    }),
    Button: { defaultProps: { size: 'md' } },
    TextInput: { defaultProps: { size: 'md' } },
    PasswordInput: { defaultProps: { size: 'md' } },
    Textarea: { defaultProps: { size: 'md' } },
    Autocomplete: { defaultProps: { size: 'md' } },
  },
});

function schemeVars(p: typeof light, scheme: 'light' | 'dark'): Record<string, string> {
  return {
    '--mantine-color-body': p.bg,
    '--mantine-color-text': p.text,
    '--mantine-color-dimmed': p.muted,
    '--mantine-color-default-border': p.border,
    '--mantine-color-error': p.badge,
    '--kdo-surface': p.surface,
    '--kdo-muted': p.muted,
    '--kdo-border': p.border,
    '--kdo-badge': p.badge,
    '--kdo-heart': p.heart,
    '--kdo-heart-empty': p.heartEmpty,
    '--kdo-warn-bg': p.warnBg,
    '--kdo-warn-text': p.warnText,
    '--kdo-warn-border': p.warnBorder,
    ...accentVars('prune', scheme),
  };
}

export const cssVariablesResolver: CSSVariablesResolver = () => ({
  variables: {},
  light: schemeVars(light, 'light'),
  dark: {
    ...schemeVars(dark, 'dark'),
    '--mantine-color-default': dark.surface,
    '--mantine-color-default-hover': '#2C2635',
  },
});
