import { downloadProfilesV2 } from './downloadProfilesV2';

const mockFetch = jest.fn();
const mockGetUser = jest.fn();
const mockGetSession = jest.fn();
const mockFrom = jest.fn();
const mockSelect = jest.fn();
const mockEq = jest.fn();
const mockLimit = jest.fn();
const mockApply = jest.fn();
const mockConfigured = jest.fn();

jest.mock('@react-native-community/netinfo', () => ({fetch: () => mockFetch()}));
jest.mock('./supabase', () => ({
  isSupabaseConfigured: () => mockConfigured(),
  supabase: {
    auth: {getUser: () => mockGetUser(), getSession: () => mockGetSession()},
    from: (...args: unknown[]) => mockFrom(...args),
  },
}));
jest.mock('./updateProfilesV2', () => ({
  applyProfileUpdateV2: (...args: unknown[]) => mockApply(...args),
}));

const db = {transaction: jest.fn()};
const payload = [{species_id: 'milkfish'}];

beforeEach(() => {
  jest.resetAllMocks();
  mockConfigured.mockReturnValue(true);
  mockFetch.mockResolvedValue({isConnected: true, isInternetReachable: true});
  mockGetUser.mockResolvedValue({data: {user: {id: 'owner'}}});
  mockGetSession.mockResolvedValue({data: {session: {user: {id: 'owner'}}}});
  mockFrom.mockReturnValue({select: mockSelect});
  mockSelect.mockReturnValue({eq: mockEq});
  mockEq.mockReturnValue({limit: mockLimit});
  mockLimit.mockResolvedValue({data: payload});
});

test('downloads only current profiles and passes them to the validated local update', async () => {
  await downloadProfilesV2(db);
  expect(mockFrom).toHaveBeenCalledWith('species_profiles');
  expect(mockEq).toHaveBeenCalledWith('is_current', true);
  expect(mockApply).toHaveBeenCalledWith(db, payload);
});

test('requires a connection and authenticated user before querying the cloud', async () => {
  mockFetch.mockResolvedValueOnce({isConnected: false});
  await expect(downloadProfilesV2(db)).rejects.toThrow('Connect to the internet');
  expect(mockGetUser).not.toHaveBeenCalled();

  mockGetUser.mockResolvedValueOnce({data: {user: null}});
  await expect(downloadProfilesV2(db)).rejects.toThrow('Sign in online');
  expect(mockFrom).not.toHaveBeenCalled();
  expect(mockApply).not.toHaveBeenCalled();
});

test('leaves local profiles alone after a request failure or account switch', async () => {
  mockLimit.mockResolvedValueOnce({error: new Error('Unavailable')});
  await expect(downloadProfilesV2(db)).rejects.toThrow('Could not download');

  mockGetSession.mockResolvedValueOnce({data: {session: {user: {id: 'other'}}}});
  await expect(downloadProfilesV2(db)).rejects.toThrow('active account changed');
  expect(mockApply).not.toHaveBeenCalled();
});
