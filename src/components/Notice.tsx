import { View } from 'react-native';
import { radius, space, toneColors, type Tone } from '@/theme';
import { Text } from './Text';

export function Notice({
  tone = 'info',
  title,
  children,
}: {
  tone?: Tone;
  title: string;
  children?: string;
}) {
  const { fg, bg } = toneColors[tone];
  return (
    <View
      accessibilityRole={tone === 'critical' ? 'alert' : undefined}
      style={{
        backgroundColor: bg,
        borderRadius: radius.surface,
        padding: space.lg,
        gap: space.xs,
      }}
    >
      <Text variant="itemTitle" color={fg}>
        {title}
      </Text>
      {children ? <Text color={fg}>{children}</Text> : null}
    </View>
  );
}
