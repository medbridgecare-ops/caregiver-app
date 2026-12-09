import { ActivityIndicator, View } from 'react-native';
import { colors, space } from '@/theme';
import { Button } from './Button';
import { Text } from './Text';

type Props =
  | { kind: 'loading'; label?: string }
  | { kind: 'empty'; title: string; hint?: string }
  | { kind: 'error'; title?: string; message: string; onRetry?: () => void };

/** One place for loading, empty and error states, so every screen handles them the same way. */
export function ScreenState(props: Props) {
  return (
    <View
      style={{
        flex: 1,
        alignItems: 'center',
        justifyContent: 'center',
        padding: space.xxl,
        gap: space.md,
      }}
    >
      {props.kind === 'loading' && (
        <>
          <ActivityIndicator size="large" color={colors.primary} />
          <Text variant="secondary">{props.label ?? 'Loading'}</Text>
        </>
      )}
      {props.kind === 'empty' && (
        <>
          <Text variant="sectionTitle">{props.title}</Text>
          {props.hint ? (
            <Text variant="secondary" style={{ textAlign: 'center' }}>
              {props.hint}
            </Text>
          ) : null}
        </>
      )}
      {props.kind === 'error' && (
        <>
          <Text variant="sectionTitle">{props.title ?? 'Could not load this'}</Text>
          <Text variant="secondary" style={{ textAlign: 'center' }}>
            {props.message}
          </Text>
          {props.onRetry ? (
            <Button label="Try again" variant="secondary" onPress={props.onRetry} />
          ) : null}
        </>
      )}
    </View>
  );
}
