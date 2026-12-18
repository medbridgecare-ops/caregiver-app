import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { render, screen } from '@testing-library/react-native';
import * as patientsApi from '@/api/patients';
import PatientsScreen from '../(app)/patients/index';
import PatientCardScreen from '../(app)/patients/[id]';

jest.mock('expo-router', () => ({
  useRouter: () => ({ push: jest.fn() }),
  useLocalSearchParams: () => ({ id: '7' }),
  Stack: { Screen: () => null },
}));
jest.mock('react-native-safe-area-context', () => ({
  SafeAreaView: ({ children }: { children: React.ReactNode }) => children,
}));

const wrap = (ui: React.ReactElement) => {
  const client = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  return <QueryClientProvider client={client}>{ui}</QueryClientProvider>;
};

const patient = {
  id: 7,
  full_legal_name: 'Margaret Ellen Hughes',
  preferred_name: 'Peggy',
  date_of_birth: '1940-01-01',
  gender: 'female',
  phone: null,
};

test('lists assigned patients by preferred name', async () => {
  jest.spyOn(patientsApi, 'listPatients').mockResolvedValue({
    patients: [patient],
    meta: { current_page: 1, last_page: 1, per_page: 20, total: 1 },
  });
  await render(wrap(<PatientsScreen />));
  expect(await screen.findByText('Peggy')).toBeTruthy();
});

test('shows an empty state when nobody is assigned', async () => {
  jest.spyOn(patientsApi, 'listPatients').mockResolvedValue({
    patients: [],
    meta: { current_page: 1, last_page: 1, per_page: 20, total: 0 },
  });
  await render(wrap(<PatientsScreen />));
  expect(await screen.findByText('No patients yet')).toBeTruthy();
});

test('the card puts allergies first and labels medication as prescribed', async () => {
  jest.spyOn(patientsApi, 'getPatient').mockResolvedValue({
    ...patient,
    assessment: null,
    allergies: [{ id: 1, substance: 'Penicillin', category: 'medication', reaction: 'Rash' }],
    medications: [
      {
        id: 2,
        name: 'Metformin',
        dosage: '500 mg',
        frequency: 'Twice daily',
        route: 'Oral',
        support_level: 'needs_reminders',
      },
    ],
  });
  await render(wrap(<PatientCardScreen />));
  expect(await screen.findByText('Penicillin')).toBeTruthy();
  expect(screen.getByText('Prescribed medication')).toBeTruthy();
  expect(screen.getByText('Needs reminders')).toBeTruthy();
});

test('the card shows the latest assessment in plain words', async () => {
  jest.spyOn(patientsApi, 'getPatient').mockResolvedValue({
    ...patient,
    allergies: [],
    medications: [],
    assessment: {
      id: 3,
      assessed_on: '2026-12-10',
      activities: { bathing: 'partial_assistance' },
      mobility_aids: 'Walking frame',
      falls_past_six_months: 0,
      weight_bearing_status: null,
      dietary_restrictions: null,
      cognitive_status: null,
      behavioural_status: null,
      sensory_impairments: null,
    },
  });
  await render(wrap(<PatientCardScreen />));
  expect(await screen.findByText('Walking frame')).toBeTruthy();
  expect(screen.getByText('0')).toBeTruthy();
  expect(screen.getByText('Needs some help')).toBeTruthy();
  expect(screen.queryByText('Weight bearing')).toBeNull();
});
