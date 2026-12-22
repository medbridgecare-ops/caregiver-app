import { useQuery } from '@tanstack/react-query';
import { useRouter } from 'expo-router';
import { useState } from 'react';
import { RefreshControl, ScrollView, View } from 'react-native';
import { getTimesheet, type Timesheet, type TimesheetVisit } from '@/api/timesheets';
import { Button, ScreenState, StatusPill, Text } from '@/components';
import { duration, weekRange, weekStart } from '@/features/hours/week';
import { useNow } from '@/features/schedule/clock';
import { displayName } from '@/features/patients/format';
import { reportHref } from '@/features/reports/open';
import { visitTimes } from '@/features/schedule/days';
import { formatDate, formatTime } from '@/lib/time';
import { colors, radius, space, type Tone } from '@/theme';

const statusPill: Record<Timesheet['status'], { tone: Tone; label: string }> = {
  open: { tone: 'neutral', label: 'Not yet reviewed' },
  reviewed: { tone: 'info', label: 'Reviewed' },
  approved: { tone: 'positive', label: 'Approved' },
};

function clocked({ clocked_in_at, clocked_out_at }: TimesheetVisit) {
  if (!clocked_in_at) return 'Not clocked in';
  if (!clocked_out_at) return `Clocked in ${formatTime(clocked_in_at)}, no clock-out`;
  return `Clocked ${formatTime(clocked_in_at)} to ${formatTime(clocked_out_at)}`;
}

const card = {
  backgroundColor: colors.surface,
  borderColor: colors.line,
  borderWidth: 1,
  borderRadius: radius.surface,
  padding: space.lg,
  gap: space.xs,
};

function Visit({ visit, now }: { visit: TimesheetVisit; now: Date }) {
  const router = useRouter();
  const name = visit.patient ? displayName(visit.patient) : 'Patient no longer assigned to you';
  const times = visitTimes({
    starts_at: visit.scheduled_starts_at,
    ends_at: visit.scheduled_ends_at,
  });
  const when = `${formatDate(visit.scheduled_starts_at)}, ${times}`;
  // A report needs the visit to have started, and the patient still to be the caregiver's.
  const canReport =
    visit.patient !== null && Date.parse(visit.scheduled_starts_at) <= now.getTime();
  return (
    <View style={card}>
      <Text variant="label">{when}</Text>
      <Text variant="itemTitle">{name}</Text>
      <Text variant="secondary">{clocked(visit)}</Text>
      <Text>Worked: {duration(visit.worked_minutes)}</Text>
      {canReport ? (
        <View style={{ paddingTop: space.sm }}>
          <Button
            label="Care report"
            accessibilityLabel={`Care report, ${name}, ${when}`}
            variant="secondary"
            onPress={() => router.push(reportHref(visit.shift_id, name, when))}
          />
        </View>
      ) : null}
    </View>
  );
}

export default function HoursScreen() {
  const [offset, setOffset] = useState(0);
  const now = useNow();
  const week = weekStart(now, offset);
  const query = useQuery({
    queryKey: ['timesheet', week],
    queryFn: ({ signal }) => getTimesheet(week, signal),
  });
  const sheet = query.data;

  return (
    <ScrollView
      contentContainerStyle={{ padding: space.lg, gap: space.md, flexGrow: 1 }}
      refreshControl={
        <RefreshControl refreshing={query.isRefetching} onRefresh={() => void query.refetch()} />
      }
    >
      <Text variant="sectionTitle" accessibilityRole="header">
        {weekRange(week)}
      </Text>
      <View style={{ flexDirection: 'row', gap: space.sm }}>
        <View style={{ flex: 1 }}>
          <Button label="Previous week" variant="secondary" onPress={() => setOffset(offset - 1)} />
        </View>
        <View style={{ flex: 1 }}>
          <Button
            label="Next week"
            variant="secondary"
            disabled={offset >= 0}
            onPress={() => setOffset(offset + 1)}
          />
        </View>
      </View>

      {query.isPending ? (
        <ScreenState kind="loading" label="Loading hours" />
      ) : !sheet ? (
        <ScreenState
          kind="error"
          message={query.error?.message ?? ''}
          onRetry={() => void query.refetch()}
        />
      ) : sheet.visits.length === 0 ? (
        <ScreenState kind="empty" title="No visits this week" />
      ) : (
        <>
          <View style={card}>
            <Text variant="screenTitle">{duration(sheet.worked_minutes)}</Text>
            <Text variant="secondary">worked of {duration(sheet.scheduled_minutes)} scheduled</Text>
            <StatusPill {...statusPill[sheet.status]} />
          </View>
          {sheet.visits.map((visit) => (
            <Visit key={visit.shift_id} visit={visit} now={now} />
          ))}
        </>
      )}
    </ScrollView>
  );
}
