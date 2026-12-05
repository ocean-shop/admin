import { Component, computed, inject, signal } from '@angular/core';
import {
  injectMutation,
  injectQuery,
  injectQueryClient,
} from '@tanstack/angular-query-experimental';
import { lastValueFrom } from 'rxjs';
import { injectRouteParam } from '@core/helpers/route-param/route-param.helper';
import { ToasterService } from '@core/services/toaster/toaster.service';
import { Breadcrumbs } from '@ui/breadcrumbs/breadcrumbs';
import { ConfirmModal } from '@ui/confirm-modal/confirm-modal';
import { InfoList } from '@ui/info-list/info-list';
import { PageHeader } from '@ui/page-header/page-header';
import { PageLayout } from '@ui/page-layout/page-layout';
import { SectionCard } from '@ui/section-card/section-card';
import { StateMessage } from '@ui/state-message/state-message';
import { resolveTableRowId } from '@ui/table/helpers/table-row.helper';
import { TableRowData } from '@ui/table/models/table-column.model';
import { Table } from '@ui/table/table';
import { SHOP_QUERY_KEYS } from '../../constants/shop-query-keys.constants';
import { buildShopSectionPageBreadcrumbs } from '../../helpers/shop-breadcrumbs/shop-breadcrumbs.helper';
import {
  USER_OAUTH_TABLE_COLUMNS,
  USER_OTP_TABLE_COLUMNS,
  USER_SESSION_REVOKE_ICON,
  USER_SESSION_TABLE_COLUMNS,
  USERS_SECTION_PATH,
  USERS_TEXTS,
} from '../users/constants/users.constants';
import {
  buildUserInfoRows,
  buildUserOauthRows,
  buildUserOtpRows,
  buildUserRoleRows,
  buildUserSessionLabel,
  buildUserSessionRows,
  removeUserSession,
} from '../users/helpers/user-mapping/user-mapping.helper';
import { UserApiItem, UserSessionRevokePayload } from '../users/models/user.model';
import { UsersService } from '../users/services/users/users.service';

@Component({
  selector: 'app-users-detail',
  imports: [
    PageLayout,
    PageHeader,
    Breadcrumbs,
    StateMessage,
    SectionCard,
    InfoList,
    Table,
    ConfirmModal,
  ],
  templateUrl: './users-detail.html',
  styleUrl: './users-detail.scss',
})
export class UsersDetail {
  private readonly usersService = inject(UsersService);
  private readonly toasterService = inject(ToasterService);
  private readonly queryClient = injectQueryClient();

  protected readonly textData = USERS_TEXTS;
  protected readonly otpColumns = USER_OTP_TABLE_COLUMNS;
  protected readonly oauthColumns = USER_OAUTH_TABLE_COLUMNS;
  protected readonly sessionColumns = USER_SESSION_TABLE_COLUMNS;
  protected readonly sessionRevokeIcon = USER_SESSION_REVOKE_ICON;

  protected readonly shopId = injectRouteParam('shopId');
  protected readonly userId = injectRouteParam('userId');
  protected readonly selectedSession = signal<TableRowData | null>(null);

  protected readonly breadcrumbItems = computed(() =>
    buildShopSectionPageBreadcrumbs(
      this.shopId(),
      USERS_SECTION_PATH,
      USERS_TEXTS.PAGE_TITLE,
      USERS_TEXTS.DETAILS_TITLE,
    ),
  );

  protected readonly userQuery = injectQuery(() => {
    const userId = this.userId();
    return {
      queryKey: userId ? SHOP_QUERY_KEYS.userById(userId) : SHOP_QUERY_KEYS.disabled('user'),
      enabled: Boolean(this.shopId() && userId),
      queryFn: () => lastValueFrom(this.usersService.getUserById(userId ?? '')),
    };
  });

  protected readonly revokeSessionMutation = injectMutation(() => ({
    mutationFn: (payload: UserSessionRevokePayload) =>
      lastValueFrom(this.usersService.revokeUserSession(payload)),
  }));

  protected readonly isLoading = computed(() => this.userQuery.isPending());
  protected readonly hasError = computed(() => this.userQuery.isError());
  protected readonly user = computed(() => this.userQuery.data() ?? null);
  protected readonly userInfoRows = computed(() => {
    const user = this.user();
    return user ? buildUserInfoRows(user) : [];
  });
  protected readonly otpRows = computed(() => buildUserOtpRows(this.user()));
  protected readonly oauthRows = computed(() => buildUserOauthRows(this.user()));
  protected readonly sessionRows = computed(() => buildUserSessionRows(this.user()));
  protected readonly roleRows = computed(() => buildUserRoleRows(this.user()));
  protected readonly isRevokeModalOpen = computed(() => this.selectedSession() !== null);
  protected readonly selectedSessionLabel = computed(() =>
    buildUserSessionLabel(this.selectedSession()),
  );
  protected readonly isRevokeLoading = computed(() => this.revokeSessionMutation.isPending());

  protected onRevokeSession(row: TableRowData): void {
    if (resolveTableRowId(row)) {
      this.selectedSession.set(row);
    }
  }

  protected onCloseRevokeModal(): void {
    if (!this.isRevokeLoading()) {
      this.selectedSession.set(null);
    }
  }

  protected onConfirmRevoke(): void {
    const userId = this.userId();
    const sessionId = resolveTableRowId(this.selectedSession() ?? {});
    if (!userId || !sessionId || this.isRevokeLoading()) {
      return;
    }

    this.revokeSessionMutation.mutate(
      { userId, sessionId },
      {
        onSuccess: () => {
          this.toasterService.success(USERS_TEXTS.SESSION_REVOKE_SUCCESS_TITLE);
          this.selectedSession.set(null);
          const queryKey = SHOP_QUERY_KEYS.userById(userId);
          this.queryClient.setQueryData<UserApiItem>(queryKey, (user) =>
            removeUserSession(user, sessionId),
          );
          this.queryClient.invalidateQueries({ queryKey });
        },
      },
    );
  }
}
