import { SafeAreaView } from 'react-native-safe-area-context';
import { ScreenState } from '@/components';

// Placeholder: built in a later phase.
export default function PatientsScreen() {
  return (
    <SafeAreaView style={{ flex: 1 }}>
      <ScreenState kind="empty" title="Patients" hint="Coming in a later phase." />
    </SafeAreaView>
  );
}
