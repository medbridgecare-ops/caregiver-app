import { ActivityIndicator, Pressable, type PressableProps } from 'react-native';
import { colors, radius, size } from '@/theme';
import { Text } from './Text';

type Props = Omit<PressableProps, 'children'> & {
  label: string;
  variant?: 'primary' | 'secondary';
  loading?: boolean;
};

export function Button({ label, variant = 'primary', loading = false, disabled, ...rest }: Props) {
  const primary = variant === 'primary';
  const inactive = disabled || loading;
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={label}
      accessibilityState={{ disabled: inactive, busy: loading }}
      disabled={inactive}
      {...rest}
      style={({ pressed }) => ({
        minHeight: size.buttonHeight,
        borderRadius: radius.control,
        alignItems: 'center',
        justifyContent: 'center',
        paddingHorizontal: 20,
        backgroundColor: primary
          ? pressed
            ? colors.primaryPressed
            : colors.primary
          : colors.surface,
        borderWidth: primary ? 0 : 1.5,
        borderColor: colors.primary,
        opacity: inactive ? 0.5 : 1,
        transform: [{ scale: pressed ? 0.98 : 1 }],
      })}
    >
      {loading ? (
        <ActivityIndicator color={primary ? colors.white : colors.primary} />
      ) : (
        <Text variant="itemTitle" color={primary ? colors.white : colors.primary}>
          {label}
        </Text>
      )}
    </Pressable>
  );
}
