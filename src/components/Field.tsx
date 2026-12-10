import { TextInput, View, type TextInputProps } from 'react-native';
import { colors, fonts, radius, size, space } from '@/theme';
import { Text } from './Text';

type Props = TextInputProps & { label: string; error?: string; hint?: string; mono?: boolean };

export function Field({ label, error, hint, mono, style, ...rest }: Props) {
  return (
    <View style={{ gap: space.xs }}>
      <Text variant="label">{label}</Text>
      <TextInput
        accessibilityLabel={label}
        placeholderTextColor={colors.inkMuted}
        {...rest}
        style={[
          {
            minHeight: size.inputHeight,
            borderWidth: error ? 2 : 1.5,
            borderColor: error ? colors.critical : colors.lineStrong,
            borderRadius: radius.control,
            backgroundColor: colors.surface,
            paddingHorizontal: space.md,
            color: colors.ink,
            fontFamily: mono ? fonts.monoSemibold : fonts.regular,
            fontSize: mono ? 22 : 17,
            letterSpacing: mono ? 1 : 0,
          },
          style,
        ]}
      />
      {error ? (
        <Text variant="secondary" color={colors.critical} accessibilityRole="alert">
          {error}
        </Text>
      ) : hint ? (
        <Text variant="secondary">{hint}</Text>
      ) : null}
    </View>
  );
}
