import { View } from 'react-native';
import type { PatientAssessment } from '@/api/patients';
import { Notice, Text } from '@/components';
import { formatDate } from '@/lib/time';
import { colors, radius, space } from '@/theme';
import { activityLabel, levelLabel } from './format';

const Item = ({ label, value }: { label: string; value: string }) => (
  <View accessible style={{ gap: 2 }}>
    <Text variant="secondary">{label}</Text>
    <Text>{value}</Text>
  </View>
);

/** The newest functional assessment (FR-PR-12), in the PRD's card order: mobility and falls first. */
export function Assessment({ assessment: a }: { assessment: PatientAssessment | null }) {
  if (!a) return <Notice tone="neutral" title="No assessment recorded" />;

  const falls = a.falls_past_six_months;
  const findings: [string, string | null][] = [
    ['Mobility aids', a.mobility_aids],
    ['Falls in the 6 months before assessment', falls === null ? null : String(falls)],
    ['Weight bearing', a.weight_bearing_status],
    ['Cognition', a.cognitive_status],
    ['Behaviour', a.behavioural_status],
    ['Sensory impairments', a.sensory_impairments],
    ['Dietary restrictions', a.dietary_restrictions],
  ];
  const activities = (Object.keys(activityLabel) as (keyof typeof activityLabel)[]).flatMap(
    (key) => {
      const level = a.activities[key];
      return level ? [[activityLabel[key], levelLabel[level]] as const] : [];
    },
  );

  return (
    <View
      style={{
        backgroundColor: colors.surface,
        borderColor: colors.line,
        borderWidth: 1,
        borderRadius: radius.surface,
        padding: space.lg,
        gap: space.md,
      }}
    >
      <Text variant="secondary">
        Assessed {formatDate(a.assessed_on)} {a.assessed_on.slice(0, 4)}
      </Text>
      {findings.map(([label, value]) =>
        value ? <Item key={label} label={label} value={value} /> : null,
      )}
      {activities.length ? (
        <>
          <Text variant="itemTitle" accessibilityRole="header">
            Daily activities
          </Text>
          {activities.map(([label, value]) => (
            <Item key={label} label={label} value={value} />
          ))}
        </>
      ) : null}
    </View>
  );
}
