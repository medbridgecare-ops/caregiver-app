import AsyncStorage from '@react-native-async-storage/async-storage';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { act, fireEvent, render, screen, waitFor } from '@testing-library/react-native';
import { Alert } from 'react-native';
import * as reportsApi from '@/api/careReports';
import { ApiError } from '@/api/client';
import CareReportScreen from '../../../app/report/[shiftId]';
import { claimDrafts, readDraft, writeDraft } from '../drafts';

jest.mock('expo-router', () => ({ useLocalSearchParams: () => ({ shiftId: '5' }) }));

const show = () =>
  render(
    <QueryClientProvider
      client={
        new QueryClient({
          defaultOptions: {
            queries: { retry: false, gcTime: Infinity },
            mutations: { gcTime: Infinity },
          },
        })
      }
    >
      <CareReportScreen />
    </QueryClientProvider>,
  );

const report: reportsApi.CareReport = {
  id: 1,
  shift_id: 5,
  status: 'draft',
  activities: 'Made lunch',
  observations: null,
  comments: null,
  latest_version: 0,
  decision_comment: null,
  decided_at: null,
  updated_at: '2026-12-22T10:00:00Z',
};
const given = (value: reportsApi.CareReport | null) =>
  jest.spyOn(reportsApi, 'getCareReport').mockResolvedValue(value);

beforeEach(() => AsyncStorage.clear());
afterEach(() => jest.restoreAllMocks());

test('saving a draft sends all sections and clears the copy on the phone', async () => {
  given(null);
  const save = jest.spyOn(reportsApi, 'saveCareReport').mockResolvedValue(report);
  await show();
  await fireEvent.changeText(await screen.findByLabelText('Activities'), 'Made lunch');
  await fireEvent.press(screen.getByText('Save draft'));
  expect(await screen.findByText('Draft saved.')).toBeTruthy();
  expect(save).toHaveBeenCalledWith(5, {
    activities: 'Made lunch',
    observations: '',
    comments: '',
  });
  expect(await readDraft(5)).toBeNull();
});

test('writing is kept on the phone when saving fails', async () => {
  given(null);
  jest.spyOn(reportsApi, 'saveCareReport').mockRejectedValue(new ApiError(0, 'No connection.'));
  await show();
  await fireEvent.changeText(await screen.findByLabelText('Comments'), 'Key is with neighbour');
  await fireEvent.press(screen.getByText('Save draft'));
  expect(await screen.findByText('Your writing is kept on this phone.')).toBeTruthy();
  expect((await readDraft(5))?.comments).toBe('Key is with neighbour');
});

test('kept writing is restored, also when the report cannot be loaded', async () => {
  await writeDraft(5, { activities: 'Half written', observations: '', comments: '' });
  jest.spyOn(reportsApi, 'getCareReport').mockRejectedValue(new ApiError(0, 'No connection.'));
  await show();
  expect((await screen.findByLabelText('Activities')).props.value).toBe('Half written');
});

test('submits only after confirming, saving first', async () => {
  given(report);
  const save = jest.spyOn(reportsApi, 'saveCareReport').mockResolvedValue(report);
  const submit = jest
    .spyOn(reportsApi, 'submitCareReport')
    .mockResolvedValue({ ...report, status: 'submitted', latest_version: 1 });
  const alert = jest.spyOn(Alert, 'alert').mockImplementation(() => {});
  await show();
  await fireEvent.press(await screen.findByText('Submit report'));
  expect(save).not.toHaveBeenCalled();
  await act(async () => alert.mock.calls[0][2]?.[1].onPress?.());
  await waitFor(() => expect(submit).toHaveBeenCalledWith(5));
  expect(save).toHaveBeenCalled();
  expect(await screen.findByText('Waiting for review')).toBeTruthy();
  expect(screen.queryByText('Save draft')).toBeNull();
});

test('an empty report cannot be submitted', async () => {
  given(null);
  const alert = jest.spyOn(Alert, 'alert').mockImplementation(() => {});
  await show();
  await fireEvent.press(await screen.findByText('Submit report'));
  expect(screen.getByText('Write something before you submit.')).toBeTruthy();
  expect(alert).not.toHaveBeenCalled();
});

test('a returned report shows why and can be edited', async () => {
  given({ ...report, status: 'returned', decision_comment: 'Add what was eaten.' });
  await show();
  expect(await screen.findByText('Add what was eaten.')).toBeTruthy();
  expect(screen.getByLabelText('Activities').props.value).toBe('Made lunch');
});

test('drafts are deleted when a different caregiver signs in, not the same one', async () => {
  const text = { activities: 'x', observations: '', comments: '' };
  await claimDrafts(1);
  await writeDraft(5, text);
  await claimDrafts(1);
  expect(await readDraft(5)).toEqual(text);
  await claimDrafts(2);
  expect(await readDraft(5)).toBeNull();
});
