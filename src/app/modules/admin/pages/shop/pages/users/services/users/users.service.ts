import { HttpClient } from '@angular/common/http';
import { inject, Injectable } from '@angular/core';
import { Observable } from 'rxjs';
import {
  UserApiItem,
  UserListQueryParams,
  UserListResponse,
  UserSessionRevokePayload,
  UserSessionRevokeResponse,
} from '../../models/user.model';
import { API_URL } from '@core/constants/api.constant';

@Injectable({
  providedIn: 'root',
})
export class UsersService {
  private readonly http = inject(HttpClient);

  getUsers(query: UserListQueryParams): Observable<UserListResponse> {
    return this.http.get<UserListResponse>(`${API_URL}/user/users`, {
      withCredentials: true,
      params: {
        page: query.page,
        limit: query.limit,
        shopId: query.shopId,
        ...(query.email ? { email: query.email } : {}),
        ...(query.phoneNumber ? { phoneNumber: query.phoneNumber } : {}),
        ...(query.sortOrder ? { sortOrder: query.sortOrder } : {}),
      },
    });
  }

  getUserById(id: string): Observable<UserApiItem> {
    return this.http.get<UserApiItem>(`${API_URL}/user/users/${id}`, {
      withCredentials: true,
    });
  }

  /** Forced logout: revokes one session of the user. */
  revokeUserSession(payload: UserSessionRevokePayload): Observable<UserSessionRevokeResponse> {
    return this.http.delete<UserSessionRevokeResponse>(
      `${API_URL}/user/users/${payload.userId}/sessions/${payload.sessionId}`,
      { withCredentials: true },
    );
  }
}
