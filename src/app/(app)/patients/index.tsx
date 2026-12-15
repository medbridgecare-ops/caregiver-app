import { useInfiniteQuery } from '@tanstack/react-query';
import { useRouter } from 'expo-router';
import { useEffect, useState } from 'react';
import { ActivityIndicator, FlatList, Pressable, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { ApiError } from '@/api/client';
import { listPatients, type AssignedPatient } from '@/api/patients';
import { Field, Rise, ScreenState, Text } from '@/components';
import { ageFrom, displayName } from '@/features/patients/format';
import { colors, radius, size, space } from '@/theme';

function useDebounced(value: string, ms = 350) {
  const [v, setV] = useState(value);
  useEffect(() => {
    const t = setTimeout(() => setV(value), ms);
    return () => clearTimeout(t);
  }, [value, ms]);
  return v;
}

function PatientRow({ patient, onPress }: { patient: AssignedPatient; onPress: () => void }) {
  const name = displayName(patient);
  const showLegal = patient.preferred_name && patient.preferred_name !== patient.full_legal_name;
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={`${name}, ${ageFrom(patient.date_of_birth)} years old. Open patient card`}
      onPress={onPress}
      style={({ pressed }) => ({
        minHeight: size.minTouchTarget + 24,
        backgroundColor: pressed ? colors.sunken : colors.surface,
        borderColor: colors.line,
        borderWidth: 1,
        borderRadius: radius.surface,
        paddingHorizontal: space.lg,
        paddingVertical: space.md,
        justifyContent: 'center',
        gap: 2,
        transform: [{ scale: pressed ? 0.98 : 1 }],
      })}
    >
      <Text variant="itemTitle">{name}</Text>
      <Text variant="secondary">
        {ageFrom(patient.date_of_birth)} years{showLegal ? ` · ${patient.full_legal_name}` : ''}
      </Text>
    </Pressable>
  );
}

export default function PatientsScreen() {
  const router = useRouter();
  const [search, setSearch] = useState('');
  const term = useDebounced(search);

  const query = useInfiniteQuery({
    queryKey: ['patients', term],
    queryFn: ({ pageParam, signal }) => listPatients(pageParam, term, signal),
    initialPageParam: 1,
    getNextPageParam: (last) =>
      last.meta.current_page < last.meta.last_page ? last.meta.current_page + 1 : undefined,
  });

  const patients = query.data?.pages.flatMap((p) => p.patients) ?? [];

  return (
    <SafeAreaView style={{ flex: 1 }} edges={['top']}>
      <View style={{ padding: space.lg, gap: space.md }}>
        <Text variant="screenTitle">Patients</Text>
        <Field
          label="Search by name"
          value={search}
          onChangeText={setSearch}
          autoCorrect={false}
          returnKeyType="search"
        />
      </View>

      {query.isPending ? (
        <ScreenState kind="loading" label="Loading patients" />
      ) : query.isError ? (
        <ScreenState
          kind="error"
          message={
            query.error instanceof ApiError
              ? query.error.message
              : 'Something went wrong. Try again.'
          }
          onRetry={() => void query.refetch()}
        />
      ) : (
        <FlatList
          data={patients}
          keyExtractor={(p) => String(p.id)}
          contentContainerStyle={{ padding: space.lg, paddingTop: 0, gap: space.sm, flexGrow: 1 }}
          renderItem={({ item, index }) => (
            <Rise index={index}>
              <PatientRow patient={item} onPress={() => router.push(`/patients/${item.id}`)} />
            </Rise>
          )}
          onEndReached={() => {
            if (query.hasNextPage && !query.isFetchingNextPage) void query.fetchNextPage();
          }}
          onEndReachedThreshold={0.4}
          refreshing={query.isRefetching && !query.isFetchingNextPage}
          onRefresh={() => void query.refetch()}
          keyboardShouldPersistTaps="handled"
          ListEmptyComponent={
            term ? (
              <ScreenState
                kind="empty"
                title="No match"
                hint={`No assigned patient matches “${term}”.`}
              />
            ) : (
              <ScreenState
                kind="empty"
                title="No patients yet"
                hint="Patients appear here once an administrator assigns them to you."
              />
            )
          }
          ListFooterComponent={
            query.isFetchingNextPage ? (
              <ActivityIndicator color={colors.primary} style={{ padding: space.lg }} />
            ) : undefined
          }
        />
      )}
    </SafeAreaView>
  );
}
