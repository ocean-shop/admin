import { provideZonelessChangeDetection } from '@angular/core';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { ActivatedRoute, convertToParamMap } from '@angular/router';
import { BehaviorSubject, of, Subject } from 'rxjs';
import { ToasterService } from '@core/services/toaster/toaster.service';
import { provideTestQueryClient } from '@testing/query-client-test.provider';
import { USERS_TEXTS } from '../users/constants/users.constants';
import { UsersService } from '../users/services/users/users.service';
import { UsersDetail } from './users-detail';

describe('UsersDetail', () => {
  let fixture: ComponentFixture<UsersDetail>;
  let component: UsersDetail;
  let paramMap$: BehaviorSubject<ReturnType<typeof convertToParamMap>>;
  let mockUsersService: {
    getUserById: ReturnType<typeof vi.fn>;
    revokeUserSession: ReturnType<typeof vi.fn>;
  };
  let mockToasterService: { success: ReturnType<typeof vi.fn> };
  const flush = async () => {
    await fixture.whenStable();
    await new Promise((resolve) => setTimeout(resolve, 0));
    fixture.detectChanges();
  };

  beforeEach(async () => {
    paramMap$ = new BehaviorSubject(convertToParamMap({ shopId: 'shop-1', userId: 'user-1' }));
    mockUsersService = {
      getUserById: vi.fn().mockReturnValue(
        of({
          id: 'user-1',
          email: 'john@example.com',
          phoneNumber: '+380991112233',
          isActive: true,
          createdAt: '2026-08-10T11:12:13.000Z',
          otps: [{ channel: 'email', purpose: 'login', attempts: 1 }],
          sessions: [
            {
              id: 'session-1',
              userAgent: 'Mozilla/5.0',
              ipAddress: '127.0.0.1',
              deviceName: 'Desktop',
            },
          ],
          oauthAccounts: [
            { id: 'oauth-1', provider: 'google', createdAt: '2026-08-10T11:12:13.000Z' },
            { id: 'oauth-2', provider: 'facebook', createdAt: '2026-08-11T11:12:13.000Z' },
          ],
          role: { name: 'customer', code: 'customer' },
        }),
      ),
      revokeUserSession: vi.fn().mockReturnValue(of({ message: 'ok' })),
    };
    mockToasterService = { success: vi.fn() };

    await TestBed.configureTestingModule({
      imports: [UsersDetail],
      providers: [
        provideZonelessChangeDetection(),
        ...provideTestQueryClient(),
        { provide: UsersService, useValue: mockUsersService },
        { provide: ToasterService, useValue: mockToasterService },
        {
          provide: ActivatedRoute,
          useValue: {
            snapshot: {
              paramMap: convertToParamMap({ shopId: 'shop-1', userId: 'user-1' }),
            },
            paramMap: paramMap$.asObservable(),
          },
        },
      ],
    }).compileComponents();

    fixture = TestBed.createComponent(UsersDetail);
    component = fixture.componentInstance;
    await flush();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });

  it('loads user by current id', () => {
    expect(mockUsersService.getUserById).toHaveBeenCalledWith('user-1');
  });

  it('renders user sections data', async () => {
    await flush();
    expect((component as any).userInfoRows().length).toBeGreaterThan(0);
    expect((component as any).otpRows()).toHaveLength(1);
    expect((component as any).sessionRows()).toHaveLength(1);
    expect((component as any).oauthRows().map((row: { provider: string }) => row.provider)).toEqual(
      ['Google', 'Facebook'],
    );
    expect((fixture.nativeElement as HTMLElement).textContent).toContain(
      USERS_TEXTS.USER_OAUTH_TITLE,
    );
    expect((component as any).roleRows().length).toBeGreaterThan(0);
  });

  describe('force logout', () => {
    const sessionRow = () => (component as any).sessionRows()[0];

    it('opens the confirm modal for the clicked session', () => {
      (component as any).onRevokeSession(sessionRow());

      expect((component as any).isRevokeModalOpen()).toBe(true);
      expect((component as any).selectedSessionLabel()).toBe('Mozilla/5.0 (127.0.0.1)');
    });

    it('ignores a row without a session id', () => {
      (component as any).onRevokeSession({ id: '' });

      expect((component as any).isRevokeModalOpen()).toBe(false);
    });

    it('closes the modal', () => {
      (component as any).onRevokeSession(sessionRow());
      (component as any).onCloseRevokeModal();

      expect((component as any).isRevokeModalOpen()).toBe(false);
    });

    it('revokes the session, shows a toast and removes the row', async () => {
      (component as any).onRevokeSession(sessionRow());
      (component as any).onConfirmRevoke();
      await flush();

      expect(mockUsersService.revokeUserSession).toHaveBeenCalledWith({
        userId: 'user-1',
        sessionId: 'session-1',
      });
      expect(mockToasterService.success).toHaveBeenCalledWith(
        USERS_TEXTS.SESSION_REVOKE_SUCCESS_TITLE,
      );
      expect((component as any).isRevokeModalOpen()).toBe(false);
      expect(mockUsersService.getUserById).toHaveBeenCalledTimes(2);
    });

    it('does nothing on confirm without a selected session', () => {
      (component as any).onConfirmRevoke();

      expect(mockUsersService.revokeUserSession).not.toHaveBeenCalled();
    });

    it('keeps the modal open while the request is pending and on error', async () => {
      const pending = new Subject<unknown>();
      mockUsersService.revokeUserSession.mockReturnValue(pending.asObservable());
      (component as any).onRevokeSession(sessionRow());
      (component as any).onConfirmRevoke();
      await flush();

      (component as any).onCloseRevokeModal();
      (component as any).onConfirmRevoke();
      expect((component as any).isRevokeModalOpen()).toBe(true);
      expect(mockUsersService.revokeUserSession).toHaveBeenCalledTimes(1);

      pending.error(new Error('fail'));
      await flush();
      expect((component as any).isRevokeModalOpen()).toBe(true);
      expect(mockToasterService.success).not.toHaveBeenCalled();
    });
  });
});
