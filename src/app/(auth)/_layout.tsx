import { Stack } from 'expo-router';
import { useStackAnimation } from '@/theme/motion';

export default function AuthLayout() {
  const animation = useStackAnimation();
  return <Stack screenOptions={{ headerShown: false, animation }} />;
}
