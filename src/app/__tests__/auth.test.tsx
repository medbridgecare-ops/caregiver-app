import { act, fireEvent, render, screen, waitFor } from '@testing-library/react-native';
import { ApiError } from '@/api/client';
import * as caregiverApi from '@/api/caregiver';
import AccessCodeScreen from '../(auth)/access-code';
import LoginScreen from '../(auth)/login';
import { useSession } from '@/features/session/store';

const mockReplace = jest.fn();
jest.mock('expo-router', () => ({
  useRouter: () => ({ replace: mockReplace }),
  Link: ({ children }: { children: React.ReactNode }) => children,
}));
jest.mock('react-native-safe-area-context', () => ({
  SafeAreaView: ({ children }: { children: React.ReactNode }) => children,
}));
jest.mock('@/lib/secureStorage', () => ({
  loadSession: jest.fn(async () => ({ token: null, accessCode: null })),
  saveAccessCode: jest.fn(async () => {}),
  saveSession: jest.fn(async () => {}),
  clearSession: jest.fn(async () => {}),
}));

beforeEach(() => {
  jest.restoreAllMocks();
  mockReplace.mockClear();
  useSession.setState({ status: 'signedOut', token: null, accessCode: null });
});

test('a revoked code shows the server message and does not continue', async () => {
  jest.spyOn(caregiverApi, 'verifyAccessCode').mockRejectedValue(
    new ApiError(422, 'Invalid', {
      access_code: ['This access code has been revoked. Ask your administrator for a new one.'],
    }),
  );
  await render(<AccessCodeScreen />);
  await fireEvent.changeText(screen.getByLabelText('Access code'), 'ABCD-EFGH-2345');
  await fireEvent.press(screen.getByRole('button', { name: 'Continue' }));
  expect(await screen.findByText(/has been revoked/)).toBeTruthy();
  expect(mockReplace).not.toHaveBeenCalled();
});

test('a valid code is kept and moves on to sign in', async () => {
  jest
    .spyOn(caregiverApi, 'verifyAccessCode')
    .mockResolvedValue({ data: null, meta: null, message: '' });
  await render(<AccessCodeScreen />);
  await fireEvent.changeText(screen.getByLabelText('Access code'), 'abcdefgh2345');
  await fireEvent.press(screen.getByRole('button', { name: 'Continue' }));
  await waitFor(() => expect(mockReplace).toHaveBeenCalledWith('/login'));
  expect(useSession.getState().accessCode).toBe('ABCDEFGH2345');
});

test('a short code is rejected before calling the server', async () => {
  const spy = jest.spyOn(caregiverApi, 'verifyAccessCode');
  await render(<AccessCodeScreen />);
  await fireEvent.changeText(screen.getByLabelText('Access code'), 'ABCD');
  await fireEvent.press(screen.getByRole('button', { name: 'Continue' }));
  expect(await screen.findByText(/all 12 characters/)).toBeTruthy();
  expect(spy).not.toHaveBeenCalled();
});

test('sign in stores the token; a revoked code sends the caregiver back for a new code', async () => {
  useSession.setState({ accessCode: 'ABCDEFGH2345' });
  const login = jest.spyOn(caregiverApi, 'login');
  login.mockResolvedValueOnce({
    data: { token: 't', expires_at: '', caregiver: {} as caregiverApi.Caregiver },
    meta: null,
    message: '',
  });
  await render(<LoginScreen />);
  await fireEvent.changeText(screen.getByLabelText('Email'), 'a@b.co');
  await fireEvent.changeText(screen.getByLabelText('Password'), 'secret-password');
  await fireEvent.press(screen.getByRole('button', { name: 'Sign in' }));
  await waitFor(() => expect(useSession.getState().status).toBe('signedIn'));

  await act(async () => {
    useSession.setState({ status: 'signedOut', token: null, accessCode: 'ABCDEFGH2345' });
  });
  login.mockRejectedValueOnce(new ApiError(422, 'Invalid', { access_code: ['Revoked'] }));
  await fireEvent.press(screen.getByRole('button', { name: 'Sign in' }));
  await waitFor(() => expect(useSession.getState().accessCode).toBeNull());
});

test('wrong credentials show the server message and keep the code', async () => {
  useSession.setState({ accessCode: 'ABCDEFGH2345' });
  jest
    .spyOn(caregiverApi, 'login')
    .mockRejectedValue(
      new ApiError(422, 'Invalid', { credentials: ['These credentials do not match.'] }),
    );
  await render(<LoginScreen />);
  await fireEvent.changeText(screen.getByLabelText('Email'), 'a@b.co');
  await fireEvent.changeText(screen.getByLabelText('Password'), 'wrong');
  await fireEvent.press(screen.getByRole('button', { name: 'Sign in' }));
  expect(await screen.findByText(/do not match/)).toBeTruthy();
  expect(useSession.getState().accessCode).toBe('ABCDEFGH2345');
});
