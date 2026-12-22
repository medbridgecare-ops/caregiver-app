import { Tabs } from 'expo-router';
import { useEffect } from 'react';
import { useWindowDimensions, type Animated } from 'react-native';
import { useOpenNotification } from '@/features/notifications/open';
import { startPushSync } from '@/features/notifications/push';
import {
  useRefreshNotifications,
  useRefreshOnForeground,
  useUnreadCount,
} from '@/features/notifications/queries';
import { colors, fonts } from '@/theme';
import { motion, useReducedMotion } from '@/theme/motion';

export default function AppLayout() {
  const reducedMotion = useReducedMotion();
  const { width } = useWindowDimensions();

  // Signed-in area only: the backend ties the push subscription to this sign-in.
  const refreshNotifications = useRefreshNotifications();
  const openNotification = useOpenNotification();
  useEffect(
    () => startPushSync(refreshNotifications, openNotification),
    [refreshNotifications, openNotification],
  );
  useRefreshOnForeground(refreshNotifications);
  const unread = useUnreadCount().data ?? 0;

  // Full-width slide in the direction of the tapped tab (the built-in `shift` only nudges).
  const slide = reducedMotion
    ? ({ animation: 'none' } as const)
    : ({
        animation: 'shift',
        transitionSpec: { animation: 'timing', config: { duration: motion.tabSlide } },
        sceneStyleInterpolator: ({ current }: { current: { progress: Animated.Value } }) => ({
          sceneStyle: {
            transform: [
              {
                translateX: current.progress.interpolate({
                  inputRange: [-1, 0, 1],
                  outputRange: [-width, 0, width],
                }),
              },
            ],
          },
        }),
      } as const);

  return (
    <Tabs
      screenOptions={{
        headerShown: false,
        ...slide,
        tabBarActiveTintColor: colors.primary,
        tabBarInactiveTintColor: colors.inkMuted,
        tabBarStyle: {
          backgroundColor: colors.surface,
          borderTopColor: colors.line,
          minHeight: 60,
        },
        tabBarLabelStyle: { fontFamily: fonts.semibold, fontSize: 13 },
      }}
    >
      <Tabs.Screen name="index" options={{ title: 'Today' }} />
      <Tabs.Screen name="patients" options={{ title: 'Patients' }} />
      <Tabs.Screen
        name="notifications"
        options={{
          title: 'Alerts',
          tabBarBadge: unread > 0 ? (unread > 99 ? '99+' : unread) : undefined,
          tabBarBadgeStyle: { backgroundColor: colors.critical, color: colors.white },
        }}
      />
      <Tabs.Screen name="account" options={{ title: 'Account' }} />
    </Tabs>
  );
}
