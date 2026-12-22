import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { useFonts } from 'expo-font';
import { Stack, useRouter, useSegments } from 'expo-router';
import * as SplashScreen from 'expo-splash-screen';
import { StatusBar } from 'expo-status-bar';
import { useEffect, useState } from 'react';
import { View } from 'react-native';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { OfflineBanner } from '@/components';
import { useSession } from '@/features/session/store';
import { colors, fonts } from '@/theme';
import { useReducedMotion, useStackAnimation } from '@/theme/motion';

void SplashScreen.preventAutoHideAsync();

export default function RootLayout() {
  const [queryClient] = useState(
    () => new QueryClient({ defaultOptions: { queries: { retry: 1 } } }),
  );
  const [fontsLoaded] = useFonts({
    'AtkinsonHyperlegibleNext-Regular': require('../../assets/fonts/AtkinsonHyperlegibleNext-Regular.ttf'),
    'AtkinsonHyperlegibleNext-Medium': require('../../assets/fonts/AtkinsonHyperlegibleNext-Medium.ttf'),
    'AtkinsonHyperlegibleNext-SemiBold': require('../../assets/fonts/AtkinsonHyperlegibleNext-SemiBold.ttf'),
    'AtkinsonHyperlegibleNext-Bold': require('../../assets/fonts/AtkinsonHyperlegibleNext-Bold.ttf'),
    'AtkinsonHyperlegibleMono-Regular': require('../../assets/fonts/AtkinsonHyperlegibleMono-Regular.ttf'),
    'AtkinsonHyperlegibleMono-SemiBold': require('../../assets/fonts/AtkinsonHyperlegibleMono-SemiBold.ttf'),
  });
  const { status, accessCode, bootstrap } = useSession();
  const segments = useSegments();
  const router = useRouter();
  const reducedMotion = useReducedMotion();
  const stackAnimation = useStackAnimation();

  useEffect(() => {
    void bootstrap();
  }, [bootstrap]);

  const ready = fontsLoaded && status !== 'loading';

  useEffect(() => {
    if (ready) void SplashScreen.hideAsync();
  }, [ready]);

  // Cached patients and notifications belong to one caregiver; the next sign-in must not see them.
  useEffect(() => {
    if (status === 'signedOut') queryClient.clear();
  }, [status, queryClient]);

  // Route guard: signed-out users only see (auth); signed-in users only see (app).
  useEffect(() => {
    if (!ready) return;
    const inAuth = segments[0] === '(auth)';
    if (status === 'signedOut') {
      // The code is asked for first; once verified and kept, only the sign-in is needed.
      const target = accessCode ? '/login' : '/access-code';
      const here = segments.join('/');
      const allowed = accessCode
        ? ['(auth)/login', '(auth)/forgot-password']
        : ['(auth)/access-code', '(auth)/forgot-password'];
      if (!allowed.includes(here)) router.replace(target);
    }
    if (status === 'signedIn' && inAuth) router.replace('/');
  }, [ready, status, accessCode, segments, router]);

  if (!ready) return null;

  return (
    <SafeAreaProvider>
      <QueryClientProvider client={queryClient}>
        <StatusBar style="dark" />
        <View style={{ flex: 1, backgroundColor: colors.paper }}>
          <OfflineBanner />
          {/* Fade, not slide, between signed-out and signed-in: the guard can switch at startup. */}
          <Stack
            screenOptions={{
              headerShown: false,
              animation: reducedMotion ? 'none' : 'fade',
              contentStyle: { backgroundColor: colors.paper },
            }}
          >
            {/* Above the tabs, so writing has the whole screen. */}
            <Stack.Screen
              name="report/[shiftId]"
              options={{
                headerShown: true,
                title: 'Care report',
                headerBackTitle: 'Back',
                animation: stackAnimation,
                headerStyle: { backgroundColor: colors.paper },
                headerShadowVisible: false,
                headerTintColor: colors.primary,
                headerTitleStyle: { fontFamily: fonts.semibold, color: colors.ink },
              }}
            />
          </Stack>
        </View>
      </QueryClientProvider>
    </SafeAreaProvider>
  );
}
