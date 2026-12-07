import { EMPTY_VALUE_PLACEHOLDER } from '@core/constants/placeholder.constants';
import { VALUE_FORMAT_TEXTS } from '@core/constants/value-format.constants';
import { formatDate } from '@core/helpers/value-format/value-format.helper';
import { USERS_TEXTS } from '../../constants/users.constants';
import {
  buildUserInfoRows,
  buildUserOauthRows,
  buildUserOtpRows,
  buildUserRoleRows,
  buildUserSessionLabel,
  buildUserSessionRows,
  mapUser,
  removeUserSession,
  resolveUserSortOrder,
} from './user-mapping.helper';

describe('user-mapping.helper', () => {
  describe('mapUser', () => {
    it('reads camelCase fields', () => {
      expect(
        mapUser({
          id: 'u-1',
          email: ' a@b.c ',
          mobileNumber: '+380',
          isActive: true,
          createdAt: 'raw',
        }),
      ).toEqual({
        id: 'u-1',
        email: 'a@b.c',
        mobileNumber: '+380',
        isActive: VALUE_FORMAT_TEXTS.YES,
        createdAt: 'raw',
      });
    });

    it('falls back to snake_case and phoneNumber fields', () => {
      const user = mapUser({ mobile_number: '+1', is_active: false, created_at: 'raw' });

      expect(user.mobileNumber).toBe('+1');
      expect(user.isActive).toBe(VALUE_FORMAT_TEXTS.NO);
      expect(user.createdAt).toBe('raw');
      expect(mapUser({ phoneNumber: '+2' }).mobileNumber).toBe('+2');
    });

    it('uses placeholders for missing values', () => {
      const user = mapUser({});

      expect(user.id).toBeTruthy();
      expect(user.email).toBe(EMPTY_VALUE_PLACEHOLDER);
      expect(user.mobileNumber).toBe(EMPTY_VALUE_PLACEHOLDER);
      expect(user.isActive).toBe(EMPTY_VALUE_PLACEHOLDER);
    });
  });

  it('resolveUserSortOrder maps newest/older', () => {
    expect(resolveUserSortOrder('newest')).toBe('desc');
    expect(resolveUserSortOrder('older')).toBe('asc');
  });

  it('buildUserInfoRows lists labelled fields', () => {
    const rows = buildUserInfoRows({ email: 'a@b.c' });

    expect(rows[0]).toEqual({ label: USERS_TEXTS.EMAIL_LABEL, value: 'a@b.c' });
    expect(rows.map((row) => row.label)).toEqual([
      USERS_TEXTS.EMAIL_LABEL,
      USERS_TEXTS.MOBILE_NUMBER_LABEL,
      USERS_TEXTS.IS_ACTIVE_LABEL,
      USERS_TEXTS.CREATED_AT_LABEL,
    ]);
  });

  it('buildUserOtpRows maps otps and tolerates missing lists', () => {
    expect(buildUserOtpRows({ otps: [{ channel: 'sms', purpose: 'login', attempts: 2 }] })).toEqual(
      [{ channel: 'sms', purpose: 'login', attempts: '2' }],
    );
    expect(buildUserOtpRows({ otps: null })).toEqual([]);
    expect(buildUserOtpRows(null)).toEqual([]);
  });

  describe('buildUserOauthRows', () => {
    it('maps known providers to display names and reads both date styles', () => {
      expect(
        buildUserOauthRows({
          oauthAccounts: [
            { id: ' acc-1 ', provider: 'google', createdAt: '2026-08-10T11:12:13.000Z' },
            { id: 'acc-2', provider: ' Facebook ', created_at: '2026-09-01T08:00:00.000Z' },
          ],
        }),
      ).toEqual([
        { id: 'acc-1', provider: 'Google', createdAt: formatDate('2026-08-10T11:12:13.000Z') },
        { id: 'acc-2', provider: 'Facebook', createdAt: formatDate('2026-09-01T08:00:00.000Z') },
      ]);
    });

    it('shows unknown providers as sent and placeholders for missing values', () => {
      expect(buildUserOauthRows({ oauthAccounts: [{ provider: 'twitter' }, {}] })).toEqual([
        { id: '', provider: 'twitter', createdAt: EMPTY_VALUE_PLACEHOLDER },
        { id: '', provider: EMPTY_VALUE_PLACEHOLDER, createdAt: EMPTY_VALUE_PLACEHOLDER },
      ]);
    });

    it('tolerates missing lists', () => {
      expect(buildUserOauthRows({ oauthAccounts: null })).toEqual([]);
      expect(buildUserOauthRows(null)).toEqual([]);
    });
  });

  it('buildUserSessionRows reads both naming styles', () => {
    expect(
      buildUserSessionRows({
        sessions: [
          {
            id: ' s-1 ',
            userAgent: 'UA',
            ipAddress: '1.1.1.1',
            deviceName: 'Phone',
            createdAt: '2026-08-10T11:12:13.000Z',
          },
          { user_agent: 'ua2', ip_address: '2.2.2.2', device_name: 'PC' },
        ],
      }),
    ).toEqual([
      {
        id: 's-1',
        userAgent: 'UA',
        ipAddress: '1.1.1.1',
        deviceName: 'Phone',
        createdAt: formatDate('2026-08-10T11:12:13.000Z'),
      },
      {
        id: '',
        userAgent: 'ua2',
        ipAddress: '2.2.2.2',
        deviceName: 'PC',
        createdAt: EMPTY_VALUE_PLACEHOLDER,
      },
    ]);
    expect(buildUserSessionRows(null)).toEqual([]);
  });

  it('buildUserSessionLabel joins user agent and IP', () => {
    expect(buildUserSessionLabel({ userAgent: 'UA', ipAddress: '1.1.1.1' })).toBe('UA (1.1.1.1)');
    expect(buildUserSessionLabel({})).toBe(
      `${EMPTY_VALUE_PLACEHOLDER} (${EMPTY_VALUE_PLACEHOLDER})`,
    );
    expect(buildUserSessionLabel(null)).toBe('');
  });

  describe('removeUserSession', () => {
    it('drops the session with the given id', () => {
      expect(
        removeUserSession({ id: 'u', sessions: [{ id: 's-1' }, { id: 's-2' }] }, 's-1'),
      ).toEqual({ id: 'u', sessions: [{ id: 's-2' }] });
    });

    it('keeps the user as is without sessions', () => {
      const user = { id: 'u', sessions: null };
      expect(removeUserSession(user, 's-1')).toBe(user);
      expect(removeUserSession(undefined, 's-1')).toBeUndefined();
    });
  });

  describe('buildUserRoleRows', () => {
    it('returns nothing without a role', () => {
      expect(buildUserRoleRows(null)).toEqual([]);
      expect(buildUserRoleRows({ role: null })).toEqual([]);
    });

    it('renders a string role as a single row', () => {
      expect(buildUserRoleRows({ role: ' admin ' })).toEqual([
        { label: USERS_TEXTS.ROLE_VALUE_LABEL, value: 'admin' },
      ]);
    });

    it('renders role object fields except the id', () => {
      expect(buildUserRoleRows({ role: { id: 'r-1', name: 'Admin', level: 2 } })).toEqual([
        { label: 'name', value: 'Admin' },
        { label: 'level', value: '2' },
      ]);
    });
  });
});
