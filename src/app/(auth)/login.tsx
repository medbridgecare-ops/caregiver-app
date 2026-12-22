import { zodResolver } from '@hookform/resolvers/zod';
import { Link } from 'expo-router';
import { useState } from 'react';
import { Controller, useForm } from 'react-hook-form';
import { KeyboardAvoidingView, Platform, Pressable, ScrollView } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { z } from 'zod';
import { ApiError } from '@/api/client';
import { formatCode, login } from '@/api/caregiver';
import { Button, Field, Notice, Text } from '@/components';
import { claimDrafts } from '@/features/reports/drafts';
import { useSession } from '@/features/session/store';
import { colors } from '@/theme';

const schema = z.object({
  email: z.email('Enter your email address.'),
  password: z.string().min(1, 'Enter your password.'),
});
type Values = z.infer<typeof schema>;

export default function LoginScreen() {
  const { accessCode, signIn, signOut } = useSession();
  const [formError, setFormError] = useState<string>();
  const { control, handleSubmit, formState } = useForm<Values>({
    resolver: zodResolver(schema),
    defaultValues: { email: '', password: '' },
  });

  const onSubmit = handleSubmit(async ({ email, password }) => {
    if (!accessCode) return;
    setFormError(undefined);
    try {
      const { data } = await login(accessCode, email.trim(), password);
      // A storage fault must not block sign-in.
      await claimDrafts(data.caregiver.id).catch(() => {});
      await signIn(data.token, accessCode);
    } catch (e) {
      if (e instanceof ApiError && e.firstError('access_code')) {
        // Revoked or unknown since it was checked: go back and ask for a code again.
        await signOut({ forgetCode: true });
        return;
      }
      setFormError(
        e instanceof ApiError
          ? (e.firstError('credentials') ?? e.message)
          : 'Something went wrong. Try again.',
      );
    }
  });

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
          <Text variant="display">Sign in</Text>
          {accessCode ? (
            <Text variant="secondary">Access code {formatCode(accessCode)}</Text>
          ) : null}
          {formError ? (
            <Notice tone="critical" title="Could not sign in">
              {formError}
            </Notice>
          ) : null}
          <Controller
            control={control}
            name="email"
            render={({ field, fieldState }) => (
              <Field
                label="Email"
                value={field.value}
                onChangeText={field.onChange}
                onBlur={field.onBlur}
                error={fieldState.error?.message}
                keyboardType="email-address"
                autoCapitalize="none"
                autoComplete="email"
                autoCorrect={false}
              />
            )}
          />
          <Controller
            control={control}
            name="password"
            render={({ field, fieldState }) => (
              <Field
                label="Password"
                value={field.value}
                onChangeText={field.onChange}
                onBlur={field.onBlur}
                error={fieldState.error?.message}
                secureTextEntry
                autoCapitalize="none"
                autoComplete="current-password"
                returnKeyType="go"
                onSubmitEditing={() => void onSubmit()}
              />
            )}
          />
          <Button
            label="Sign in"
            onPress={() => void onSubmit()}
            loading={formState.isSubmitting}
          />
          <Link href="/forgot-password" asChild>
            <Pressable accessibilityRole="link" style={{ minHeight: 48, justifyContent: 'center' }}>
              <Text color={colors.primary} variant="label">
                Forgot your password?
              </Text>
            </Pressable>
          </Link>
          <Pressable
            accessibilityRole="button"
            onPress={() => void signOut({ forgetCode: true })}
            style={{ minHeight: 48, justifyContent: 'center' }}
          >
            <Text color={colors.primary} variant="label">
              Use a different access code
            </Text>
          </Pressable>
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}
