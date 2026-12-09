import type { TextStyle } from 'react-native';
import { colors } from './tokens';

// Atkinson Hyperlegible keeps similar characters apart (Il1, O0): names, dosages, times.
export const fonts = {
  regular: 'AtkinsonHyperlegibleNext-Regular',
  medium: 'AtkinsonHyperlegibleNext-Medium',
  semibold: 'AtkinsonHyperlegibleNext-SemiBold',
  bold: 'AtkinsonHyperlegibleNext-Bold',
  mono: 'AtkinsonHyperlegibleMono-Regular',
  monoSemibold: 'AtkinsonHyperlegibleMono-SemiBold',
} as const;

// Body is 17pt: read on a phone, in varied light, on the move. Text scaling stays enabled.
export const type = {
  display: { fontFamily: fonts.bold, fontSize: 29, lineHeight: 36, letterSpacing: -0.3 },
  screenTitle: { fontFamily: fonts.bold, fontSize: 24, lineHeight: 30, letterSpacing: -0.2 },
  sectionTitle: { fontFamily: fonts.semibold, fontSize: 20, lineHeight: 26 },
  itemTitle: { fontFamily: fonts.semibold, fontSize: 17, lineHeight: 24 },
  body: { fontFamily: fonts.regular, fontSize: 17, lineHeight: 25 },
  secondary: { fontFamily: fonts.regular, fontSize: 15, lineHeight: 22, color: colors.inkMuted },
  label: { fontFamily: fonts.semibold, fontSize: 15, lineHeight: 22 },
  pill: { fontFamily: fonts.semibold, fontSize: 14, lineHeight: 18 },
  code: { fontFamily: fonts.monoSemibold, fontSize: 22, lineHeight: 30, letterSpacing: 1 },
} satisfies Record<string, TextStyle>;

export type TypeVariant = keyof typeof type;
