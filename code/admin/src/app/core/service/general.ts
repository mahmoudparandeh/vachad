import { HttpClient } from '@angular/common/http';
import { inject, Service } from '@angular/core';
import { map, Observable, retry, timer } from 'rxjs';
import { environment } from '../../../environments/environment.develop';
import { RoleDto } from '../../feature/configuration/model/role.model';
import { AuthUser } from '../auth/model/auth';
import { AuthService } from '../auth/auth.service';
import { DateInfo } from '../model/general';
import { QueryBuilder } from '../util/query-builder';
import { RoleService } from '../../feature/configuration/service/role';

@Service()
export class GeneralService {
  private readonly auth = inject(AuthService);
  private readonly roleService = inject(RoleService);
  httpClient = inject(HttpClient);
  baseUrl = environment.adminApiUrl;

  getCurrentData(): Observable<DateInfo> {
    return this.httpClient
      .get<DateInfo>('https://shamsimiladi.com/api/v1/today?tz=Asia/Tehran')
      .pipe(
        retry({
          count: 5,
          delay: (_, retryCount) => {
            const delay = 1000 * Math.pow(2, retryCount);
            return timer(delay);
          },
          resetOnSuccess: true,
        }),
      );
  }

  getCurrentUser(): Observable<{ user: AuthUser }> {
    return this.auth.me().pipe(map((user) => ({ user })));
  }

  getAllRoles(): Observable<RoleDto[]> {
    return this.roleService.all();
  }
}
