// Ported from medbridge-design-system-flutter (v0.1.0). Keep values in step with that package.

export const colors = {
  paper: '#F6F7F5',
  surface: '#FFFFFF',
  sunken: '#EEF0ED',
  ink: '#1D2530',
  inkMuted: '#56606B',
  line: '#D4DAD5',
  lineStrong: '#8A939C',
  primary: '#2E3A87',
  primaryPressed: '#252F70',
  primarySoft: '#E8EAF6',
  positive: '#1E5E3E',
  positiveSoft: '#E6F2EA',
  caution: '#7A4B00',
  cautionSoft: '#FBEFD6',
  critical: '#A3242B',
  criticalStrong: '#8E1F25',
  criticalSoft: '#FBE7E6',
  neutral: '#47515B',
  neutralSoft: '#ECEEEE',
  info: '#2E3A87',
  infoSoft: '#E8EAF6',
  white: '#FFFFFF',
} as const;

export const space = { xs: 4, sm: 8, md: 12, lg: 16, xl: 20, xxl: 24, xxxl: 32 } as const;

export const radius = { control: 4, surface: 8, pill: 999 } as const;

export const size = {
  minTouchTarget: 48,
  buttonHeight: 52,
  buttonHeightCompact: 48,
  inputHeight: 52,
  icon: 20,
  iconSmall: 16,
} as const;

export type Tone = 'positive' | 'caution' | 'critical' | 'neutral' | 'info';

export const toneColors: Record<Tone, { fg: string; bg: string }> = {
  positive: { fg: colors.positive, bg: colors.positiveSoft },
  caution: { fg: colors.caution, bg: colors.cautionSoft },
  critical: { fg: colors.critical, bg: colors.criticalSoft },
  neutral: { fg: colors.neutral, bg: colors.neutralSoft },
  info: { fg: colors.info, bg: colors.infoSoft },
};
