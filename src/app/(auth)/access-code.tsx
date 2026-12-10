import { useRouter } from 'expo-router';
import { useState } from 'react';
import { KeyboardAvoidingView, Platform, ScrollView } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { ApiError } from '@/api/client';
import { formatCode, normaliseCode, verifyAccessCode } from '@/api/caregiver';
import { Button, Field, Text } from '@/components';
import { useSession } from '@/features/session/store';

export default function AccessCodeScreen() {
  const router = useRouter();
  const rememberCode = useSession((s) => s.rememberCode);
  const [code, setCode] = useState('');
  const [error, setError] = useState<string>();
  const [busy, setBusy] = useState(false);

  const submit = async () => {
    const normalised = normaliseCode(code);
    if (normalised.length < 12) {
      setError('Enter all 12 characters of your access code.');
      return;
    }
    setBusy(true);
    setError(undefined);
    try {
      await verifyAccessCode(normalised);
      await rememberCode(normalised);
      router.replace('/login');
    } catch (e) {
      // The server says whether the code is unknown or revoked (CG-6); show its words.
      setError(
        e instanceof ApiError
          ? (e.firstError('access_code') ?? e.message)
          : 'Something went wrong. Try again.',
      );
    } finally {
      setBusy(false);
    }
  };

  return (
    <SafeAreaView style={{ flex: 1 }}>
      <KeyboardAvoidingView
        style={{ flex: 1 }}
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
      >
        <ScrollView
          contentContainerStyle={{ flexGrow: 1, justifyContent: 'center', padding: 24, gap: 20 }}
          keyboardShouldPersistTaps="handled"
        >
          <Text variant="display">Enter your access code</Text>
          <Text variant="secondary">
            Your administrator gave you a 12-character code. You only need to enter it once on this
            phone.
          </Text>
          <Field
            label="Access code"
            mono
            value={formatCode(normaliseCode(code))}
            onChangeText={(t) => {
              setCode(t);
              setError(undefined);
            }}
            error={error}
            autoCapitalize="characters"
            autoCorrect={false}
            autoComplete="off"
            maxLength={14}
            placeholder="XXXX-XXXX-XXXX"
            returnKeyType="go"
            onSubmitEditing={submit}
          />
          <Button label="Continue" onPress={submit} loading={busy} />
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}
