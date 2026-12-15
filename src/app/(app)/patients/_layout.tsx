import { Stack } from 'expo-router';
import { colors, fonts } from '@/theme';
import { useStackAnimation } from '@/theme/motion';

export default function PatientsLayout() {
  const animation = useStackAnimation();
  return (
    <Stack
      screenOptions={{
        animation,
        headerStyle: { backgroundColor: colors.paper },
        headerShadowVisible: false,
        headerTintColor: colors.primary,
        headerTitleStyle: { fontFamily: fonts.semibold, color: colors.ink },
        contentStyle: { backgroundColor: colors.paper },
      }}
    >
      <Stack.Screen name="index" options={{ headerShown: false }} />
      <Stack.Screen name="[id]" options={{ title: 'Patient', headerBackTitle: 'Patients' }} />
    </Stack>
  );
}
