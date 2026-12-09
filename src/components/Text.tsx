import { Text as RNText, type TextProps } from 'react-native';
import { colors, type, type TypeVariant } from '@/theme';

type Props = TextProps & { variant?: TypeVariant; color?: string };

export function Text({ variant = 'body', color, style, ...rest }: Props) {
  return <RNText {...rest} style={[type[variant], { color: color ?? colors.ink }, style]} />;
}
