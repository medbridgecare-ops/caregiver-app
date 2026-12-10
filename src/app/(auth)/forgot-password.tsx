import { useState } from 'react';
import { ScrollView } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { ApiError } from '@/api/client';
import { forgotPassword } from '@/api/caregiver';
import { Button, Field, Notice, Text } from '@/components';

export default function ForgotPasswordScreen() {
  const [email, setEmail] = useState('');
  const [error, setError] = useState<string>();
  const [sent, setSent] = useState(false);
  const [busy, setBusy] = useState(false);

  const submit = async () => {
    setBusy(true);
    setError(undefined);
    try {
      await forgotPassword(email.trim());
      setSent(true);
    } catch (e) {
      setError(
        e instanceof ApiError
          ? (e.firstError('email') ?? e.message)
          : 'Something went wrong. Try again.',
      );
    } finally {
      setBusy(false);
    }
  };

  return (
    <SafeAreaView style={{ flex: 1 }}>
      <ScrollView
        contentContainerStyle={{ flexGrow: 1, justifyContent: 'center', padding: 24, gap: 20 }}
        keyboardShouldPersistTaps="handled"
      >
        <Text variant="display">Reset your password</Text>
        {sent ? (
          <Notice tone="positive" title="Check your email">
            If this address has an account, we have sent a link to set a new password.
          </Notice>
        ) : (
          <>
            <Text variant="secondary">
              Enter the email address your administrator registered for you.
            </Text>
            <Field
              label="Email"
              value={email}
              onChangeText={setEmail}
              error={error}
              keyboardType="email-address"
              autoCapitalize="none"
              autoComplete="email"
              autoCorrect={false}
            />
            <Button
              label="Send reset link"
              onPress={submit}
              loading={busy}
              disabled={!email.trim()}
            />
          </>
        )}
      </ScrollView>
    </SafeAreaView>
  );
}
