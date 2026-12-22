import { useQuery } from '@tanstack/react-query';
import { useRouter } from 'expo-router';
import { useState } from 'react';
import { View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { logout, me } from '@/api/caregiver';
import { Button, ScreenState, Text } from '@/components';
import { useSession } from '@/features/session/store';

export default function AccountScreen() {
  const router = useRouter();
  const signOut = useSession((s) => s.signOut);
  const [busy, setBusy] = useState(false);
  const { data, isPending, error, refetch } = useQuery({ queryKey: ['me'], queryFn: me });

  const onSignOut = async () => {
    setBusy(true);
    try {
      await logout();
    } catch {
      // Offline or already expired: still end the session on this phone.
    }
    await signOut();
  };

  if (isPending) return <ScreenState kind="loading" />;
  if (error)
    return <ScreenState kind="error" message={error.message} onRetry={() => void refetch()} />;

  const caregiver = data.data;
  return (
    <SafeAreaView style={{ flex: 1, padding: 24, gap: 20 }}>
      <Text variant="screenTitle">Account</Text>
      <View style={{ gap: 4 }}>
        <Text variant="itemTitle">{caregiver.name}</Text>
        <Text variant="secondary">{caregiver.email}</Text>
        <Text variant="secondary">{caregiver.phone}</Text>
      </View>
      <View style={{ gap: 12 }}>
        <Button
          label="My hours"
          variant="secondary"
          onPress={() => router.push('/account/hours')}
        />
        <Button label="Leave" variant="secondary" onPress={() => router.push('/account/leave')} />
        <Button
          label="Notice board"
          variant="secondary"
          onPress={() => router.push('/account/notices')}
        />
      </View>
      <Button label="Sign out" variant="secondary" onPress={onSignOut} loading={busy} />
    </SafeAreaView>
  );
}
