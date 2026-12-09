import { SafeAreaView } from 'react-native-safe-area-context';
import { Text } from '@/components';

// Placeholder for the Phase 1 access code screen.
export default function AccessCodeScreen() {
  return (
    <SafeAreaView style={{ flex: 1, padding: 24, justifyContent: 'center', gap: 12 }}>
      <Text variant="screenTitle">Enter your access code</Text>
      <Text variant="secondary">Your administrator gave you this code.</Text>
    </SafeAreaView>
  );
}
