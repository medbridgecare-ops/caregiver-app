import { SafeAreaView } from 'react-native-safe-area-context';
import { ScreenState } from '@/components';

// Placeholder: built in a later phase.
export default function TodayScreen() {
  return (
    <SafeAreaView style={{ flex: 1 }}>
      <ScreenState kind="empty" title="Today" hint="Coming in a later phase." />
    </SafeAreaView>
  );
}
