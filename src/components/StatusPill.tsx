import { View } from 'react-native';
import { radius, toneColors, type Tone } from '@/theme';
import { Text } from './Text';

// Status is never colour alone: a glyph, a word and a colour together.
const glyph: Record<Tone, string> = {
  positive: '✓',
  caution: '!',
  critical: '✕',
  neutral: '•',
  info: 'i',
};

export function StatusPill({ tone, label }: { tone: Tone; label: string }) {
  const { fg, bg } = toneColors[tone];
  return (
    <View
      accessible
      accessibilityLabel={label}
      style={{
        flexDirection: 'row',
        alignSelf: 'flex-start',
        gap: 6,
        backgroundColor: bg,
        borderRadius: radius.pill,
        paddingHorizontal: 10,
        paddingVertical: 3,
      }}
    >
      <Text variant="pill" color={fg} importantForAccessibility="no">
        {glyph[tone]}
      </Text>
      <Text variant="pill" color={fg} importantForAccessibility="no">
        {label}
      </Text>
    </View>
  );
}
