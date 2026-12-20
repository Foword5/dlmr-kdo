import { Card, createTheme, type CSSVariablesResolver } from '@mantine/core';

// Palette « Prune » — voir docs/DESIGN.md
export const colors = {
  bg: '#F7F5F9',
  surface: '#FFFFFF',
  text: '#231B2A',
  muted: '#625A6B',
  border: '#E2DCE8',
  primary: '#6A3F86',
  soft: '#EEE6F4',
  softText: '#57326F',
  badge: '#C2410C',
  heart: '#D6336C',
  heartEmpty: '#D9CFE0',
  warnBg: '#FDF0DC',
  warnText: '#7A4208',
  warnBorder: '#EBC386',
};

const font = "'Inter Variable', system-ui, sans-serif";

export const theme = createTheme({
  primaryColor: 'prune',
  primaryShade: 6,
  colors: {
    prune: ['#F6F1FA', '#EEE6F4', '#DCCBE8', '#C6AAD9', '#AE88C7',
            '#8F62AC', '#6A3F86', '#57326F', '#46285A', '#341D43'],
  },
  black: colors.text,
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

export const cssVariablesResolver: CSSVariablesResolver = () => ({
  variables: {
    '--kdo-muted': colors.muted,
    '--kdo-border': colors.border,
    '--kdo-soft': colors.soft,
    '--kdo-soft-text': colors.softText,
    '--kdo-badge': colors.badge,
    '--kdo-warn-bg': colors.warnBg,
    '--kdo-warn-text': colors.warnText,
    '--kdo-warn-border': colors.warnBorder,
  },
  light: {
    '--mantine-color-body': colors.bg,
    '--mantine-color-dimmed': colors.muted,
    '--mantine-color-default-border': colors.border,
    '--mantine-color-error': colors.badge,
  },
  dark: {},
});
