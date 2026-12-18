import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { fireEvent, render, screen, waitFor } from '@testing-library/react-native';
import { ApiError } from '@/api/client';
import * as leaveApi from '@/api/leave';
import LeaveScreen from '../(app)/account/leave';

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
      <LeaveScreen />
    </QueryClientProvider>,
  );
const request: leaveApi.CaregiverLeaveRequest = {
  id: 1,
  starts_on: '2099-06-01',
  ends_on: '2099-06-05',
  reason: null,
  status: 'declined',
  decline_reason: 'Short staffed that week',
  decided_at: null,
  created_at: '2026-12-17T09:00:00Z',
};
const given = (requests: leaveApi.CaregiverLeaveRequest[]) =>
  jest.spyOn(leaveApi, 'listLeave').mockResolvedValue({
    requests,
    meta: { current_page: 1, last_page: 1, per_page: 20, total: requests.length },
  });
const fill = async (from: string, to: string) => {
  await fireEvent.press(await screen.findByText('Request leave'));
  await fireEvent.changeText(screen.getByLabelText('First day off'), from);
  await fireEvent.changeText(screen.getByLabelText('Last day off'), to);
  await fireEvent.press(screen.getByText('Send request'));
};
afterEach(() => jest.restoreAllMocks());

test('a declined request shows why', async () => {
  given([request]);
  await show();
  expect(await screen.findByText(/Short staffed that week/)).toBeTruthy();
  expect(screen.getByText('Declined')).toBeTruthy();
});

test('invalid dates are caught before calling the API', async () => {
  given([]);
  const post = jest.spyOn(leaveApi, 'requestLeave');
  await show();
  await fill('31/02/2099', 'soon');
  expect(screen.getAllByText('Enter a date like 24/12/2026.')).toHaveLength(2);
  expect(post).not.toHaveBeenCalled();
});

test('sends ISO dates and a null reason when none is given', async () => {
  given([]);
  const post = jest.spyOn(leaveApi, 'requestLeave').mockResolvedValue(request);
  await show();
  await fill('01/06/2099', '05/06/2099');
  await waitFor(() =>
    expect(post.mock.calls[0]?.[0]).toEqual({
      starts_on: '2099-06-01',
      ends_on: '2099-06-05',
      reason: null,
    }),
  );
});

test('a refusal from the backend is shown and the form stays open', async () => {
  given([]);
  jest
    .spyOn(leaveApi, 'requestLeave')
    .mockRejectedValue(new ApiError(422, 'You already have leave on these days.'));
  await show();
  await fill('01/06/2099', '05/06/2099');
  expect(await screen.findByText('You already have leave on these days.')).toBeTruthy();
  expect(screen.getByText('Send request')).toBeTruthy();
});
