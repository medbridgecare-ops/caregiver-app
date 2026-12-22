import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useLocalSearchParams } from 'expo-router';
import { useEffect, useState } from 'react';
import { Alert, KeyboardAvoidingView, ScrollView, View } from 'react-native';
import {
  getCareReport,
  saveCareReport,
  submitCareReport,
  type CareReport,
  type CareReportStatus,
  type ReportSections,
} from '@/api/careReports';
import { ApiError } from '@/api/client';
import { Button, Field, Notice, ScreenState, StatusPill, Text } from '@/components';
import { readDraft, removeDraft, writeDraft } from '@/features/reports/drafts';
import { space, type Tone } from '@/theme';

const statusPill: Record<CareReportStatus, { tone: Tone; label: string }> = {
  draft: { tone: 'neutral', label: 'Draft' },
  submitted: { tone: 'info', label: 'Waiting for review' },
  returned: { tone: 'caution', label: 'Returned to you' },
  approved: { tone: 'positive', label: 'Approved' },
};

const sections = [
  { key: 'activities', label: 'Activities', hint: 'What you did during the visit.' },
  { key: 'observations', label: 'Observations', hint: 'What you noticed about the person.' },
  { key: 'comments', label: 'Comments', hint: 'Anything else the office should know.' },
] as const;

const fromServer = (report: CareReport | null): ReportSections => ({
  activities: report?.activities ?? '',
  observations: report?.observations ?? '',
  comments: report?.comments ?? '',
});

const isLocked = (report: CareReport | null) =>
  report?.status === 'submitted' || report?.status === 'approved';

type FormProps = { shiftId: number; report: CareReport | null; draft: ReportSections | null };

function ReportForm({ shiftId, report, draft }: FormProps) {
  const client = useQueryClient();
  const [text, setText] = useState(() => draft ?? fromServer(report));
  const [unsaved, setUnsaved] = useState(draft !== null);
  const [empty, setEmpty] = useState(false);
  const store = (next: CareReport) => client.setQueryData(['care-report', shiftId], next);

  const send = useMutation({
    // Fail at once when offline, so nothing is submitted later without the caregiver knowing.
    networkMode: 'always',
    mutationFn: async (submit: boolean) => {
      store(await saveCareReport(shiftId, text));
      await removeDraft(shiftId);
      setUnsaved(false);
      if (submit) store(await submitCareReport(shiftId));
    },
  });

  const change = (key: keyof ReportSections, value: string) => {
    const next = { ...text, [key]: value };
    setText(next);
    setUnsaved(true);
    setEmpty(false);
    send.reset();
    void writeDraft(shiftId, next);
  };

  const confirmSubmit = () => {
    if (!Object.values(text).some((v) => v.trim())) return setEmpty(true);
    Alert.alert(
      'Submit this report?',
      'You cannot change it after this unless the office returns it to you.',
      [
        { text: 'Cancel', style: 'cancel' },
        { text: 'Submit report', onPress: () => send.mutate(true) },
      ],
    );
  };

  return (
    <>
      {report?.status === 'returned' && report.decision_comment ? (
        <Notice tone="caution" title="The office asked for a change">
          {report.decision_comment}
        </Notice>
      ) : null}
      {sections.map(({ key, label, hint }) => (
        <Field
          key={key}
          label={label}
          hint={hint}
          value={text[key]}
          onChangeText={(value) => change(key, value)}
          editable={!send.isPending}
          maxLength={10000}
          multiline
          style={{ minHeight: 128, paddingVertical: space.md, textAlignVertical: 'top' }}
        />
      ))}
      {empty ? <Notice tone="critical" title="Write something before you submit." /> : null}
      {send.isError ? (
        <Notice tone="critical" title={send.error.message}>
          {unsaved ? 'Your writing is kept on this phone.' : 'Your draft was saved.'}
        </Notice>
      ) : send.isSuccess ? (
        <Notice tone="positive" title="Draft saved." />
      ) : unsaved ? (
        <Text variant="secondary">Kept on this phone. Not yet saved to the office.</Text>
      ) : null}
      <Button
        label="Submit report"
        loading={send.isPending && send.variables}
        disabled={send.isPending}
        onPress={confirmSubmit}
      />
      <Button
        label="Save draft"
        variant="secondary"
        loading={send.isPending && !send.variables}
        disabled={send.isPending}
        onPress={() => send.mutate(false)}
      />
    </>
  );
}

function ReadOnly({ report }: { report: CareReport }) {
  return (
    <>
      {sections.map(({ key, label }) => (
        <View key={key} style={{ gap: space.xs }}>
          <Text variant="label" accessibilityRole="header">
            {label}
          </Text>
          <Text>{report[key] || 'Nothing written.'}</Text>
        </View>
      ))}
    </>
  );
}

export default function CareReportScreen() {
  const params = useLocalSearchParams<{ shiftId: string; name?: string; when?: string }>();
  const shiftId = Number(params.shiftId);
  const query = useQuery({
    queryKey: ['care-report', shiftId],
    queryFn: ({ signal }) => getCareReport(shiftId, signal),
  });
  const [draft, setDraft] = useState<ReportSections | null>();
  useEffect(() => {
    void readDraft(shiftId).then(setDraft);
  }, [shiftId]);

  const report = query.data ?? null;
  const locked = isLocked(report);
  useEffect(() => {
    if (locked) void removeDraft(shiftId);
  }, [locked, shiftId]);

  // Wait for a fresh answer, so the form never starts from an out-of-date cached copy.
  if (draft === undefined || !query.isFetchedAfterMount)
    return <ScreenState kind="loading" label="Loading report" />;

  const offline = query.error instanceof ApiError && query.error.isNetwork;
  if (query.isError && query.data === undefined && !(offline && draft))
    return (
      <ScreenState
        kind="error"
        message={query.error.message}
        onRetry={() => void query.refetch()}
      />
    );

  return (
    <KeyboardAvoidingView style={{ flex: 1 }} behavior="padding" keyboardVerticalOffset={96}>
      <ScrollView
        contentContainerStyle={{ padding: space.lg, paddingBottom: space.xxxl, gap: space.lg }}
        keyboardShouldPersistTaps="handled"
      >
        {params.name ? (
          <View style={{ gap: space.xs }}>
            <Text variant="sectionTitle">{params.name}</Text>
            {params.when ? <Text variant="secondary">{params.when}</Text> : null}
          </View>
        ) : null}
        {report ? <StatusPill {...statusPill[report.status]} /> : null}
        {report && locked ? (
          <ReadOnly report={report} />
        ) : (
          <ReportForm shiftId={shiftId} report={report} draft={draft} />
        )}
      </ScrollView>
    </KeyboardAvoidingView>
  );
}
