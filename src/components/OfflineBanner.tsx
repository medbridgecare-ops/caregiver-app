import NetInfo from '@react-native-community/netinfo';
import { useEffect, useState } from 'react';
import { View } from 'react-native';
import { colors, space } from '@/theme';
import { Text } from './Text';

/** The app needs a connection (NFR-16). Say so plainly; drafts stay on the device. */
export function OfflineBanner() {
  const [offline, setOffline] = useState(false);
  useEffect(
    () =>
      NetInfo.addEventListener((s) =>
        setOffline(s.isConnected === false || s.isInternetReachable === false),
      ),
    [],
  );
  if (!offline) return null;
  return (
    <View
      accessibilityRole="alert"
      style={{ backgroundColor: colors.cautionSoft, padding: space.md }}
    >
      <Text variant="label" color={colors.caution}>
        No connection. Medbridge needs the internet. Anything you have written is kept on this
        phone.
      </Text>
    </View>
  );
}
