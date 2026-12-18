import { useQuery } from '@tanstack/react-query';
import { Stack, useLocalSearchParams } from 'expo-router';
import { Linking, ScrollView, View } from 'react-native';
import { ApiError } from '@/api/client';
import { getPatient, type PatientAllergy, type PatientMedication } from '@/api/patients';
import { Button, Notice, Rise, ScreenState, StatusPill, Text } from '@/components';
import { Assessment } from '@/features/patients/Assessment';
import {
  ageFrom,
  allergyCategoryLabel,
  displayName,
  supportLabel,
} from '@/features/patients/format';
import { colors, radius, space } from '@/theme';

const Section = ({ title, children }: { title: string; children: React.ReactNode }) => (
  <View style={{ gap: space.sm }}>
    <Text variant="sectionTitle" accessibilityRole="header">
      {title}
    </Text>
    {children}
  </View>
);

const Card = ({ children, accent }: { children: React.ReactNode; accent?: string }) => (
  <View
    style={{
      backgroundColor: colors.surface,
      borderColor: accent ?? colors.line,
      borderWidth: accent ? 2 : 1,
      borderRadius: radius.surface,
      padding: space.lg,
      gap: space.xs,
    }}
  >
    {children}
  </View>
);

function Allergy({ a }: { a: PatientAllergy }) {
  return (
    <Card accent={colors.critical}>
      <Text variant="itemTitle" color={colors.critical}>
        {a.substance}
      </Text>
      <Text variant="secondary">
        {allergyCategoryLabel[a.category]}
        {a.reaction ? ` · Reaction: ${a.reaction}` : ''}
      </Text>
    </Card>
  );
}

function Medication({ m }: { m: PatientMedication }) {
  return (
    <Card>
      <Text variant="itemTitle">{m.name}</Text>
      <Text>
        {m.dosage} · {m.frequency}
      </Text>
      <Text variant="secondary">Route: {m.route}</Text>
      <View style={{ marginTop: space.xs }}>
        <StatusPill tone="info" label={supportLabel[m.support_level]} />
      </View>
    </Card>
  );
}

export default function PatientCardScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const query = useQuery({
    queryKey: ['patient', id],
    queryFn: ({ signal }) => getPatient(Number(id), signal),
  });

  if (query.isPending) return <ScreenState kind="loading" label="Loading patient" />;
  if (query.isError) {
    const gone = query.error instanceof ApiError && query.error.httpStatus === 404;
    return (
      <ScreenState
        kind="error"
        title={gone ? 'Patient not available' : undefined}
        message={
          gone
            ? 'This patient is no longer assigned to you.'
            : query.error instanceof ApiError
              ? query.error.message
              : 'Something went wrong. Try again.'
        }
        onRetry={gone ? undefined : () => void query.refetch()}
      />
    );
  }

  const p = query.data;
  return (
    <>
      <Stack.Screen options={{ title: displayName(p) }} />
      <ScrollView contentContainerStyle={{ padding: space.lg }}>
        <Rise>
          <View style={{ gap: space.xxl }}>
            <View style={{ gap: space.xs }}>
              <Text variant="display">{displayName(p)}</Text>
              <Text variant="secondary">
                {ageFrom(p.date_of_birth)} years{p.gender ? ` · ${p.gender}` : ''}
                {p.preferred_name && p.preferred_name !== p.full_legal_name
                  ? ` · ${p.full_legal_name}`
                  : ''}
              </Text>
            </View>

            {p.phone ? (
              <Button
                label={`Call ${p.phone}`}
                variant="secondary"
                onPress={() => void Linking.openURL(`tel:${p.phone}`)}
              />
            ) : null}

            <Section title="Allergies">
              {p.allergies.length ? (
                p.allergies.map((a) => <Allergy key={a.id} a={a} />)
              ) : (
                <Notice tone="neutral" title="No allergies recorded" />
              )}
            </Section>

            <Section title="Prescribed medication">
              <Text variant="secondary">
                This is the regimen on record. It does not show what has been given.
              </Text>
              {p.medications.length ? (
                p.medications.map((m) => <Medication key={m.id} m={m} />)
              ) : (
                <Notice tone="neutral" title="No medication recorded" />
              )}
            </Section>

            <Section title="Care needs">
              <Assessment assessment={p.assessment} />
            </Section>
          </View>
        </Rise>
      </ScrollView>
    </>
  );
}
