import { viewQuery } from '../../../core/state/view-query';
import { inject, Service } from '@angular/core';
import { from, map, Observable, of, switchMap, tap, throwError } from 'rxjs';
import type { RoleDetailResponseDto, RoleResponseDto, UpdateRoleDto } from '../../../core/api/generated-contracts';
import { Pagination } from '../../../core/model/pagination';
import { AccessControlService } from '../../../core/access-control/access-control.service';
import { SessionService } from '../../../core/service/session.service';
import { RoleView, RoleFormValue } from '../model/role.model';
import { RoleStatus } from '../model/role.enum';
import { clearOnSessionChange } from '../../../core/util/session-scope';

@Service()
export class RoleService {
  private readonly api = inject(AccessControlService);
  private readonly session = inject(SessionService);
  private readonly pendingCreates = new Map<string, RoleView>();

  constructor() { clearOnSessionChange(() => this.pendingCreates.clear()); }

  private view(role: RoleResponseDto | RoleDetailResponseDto): RoleView {
    return {
      ...role, description: typeof role.description === 'string' ? role.description : '',
      status: role.status ? RoleStatus.Active : RoleStatus.Deactive, frontendLoginAllowed: undefined, adminPanelLoginAllowed: undefined,
      permissions: 'permissions' in role ? role.permissions.map(permission => ({ ...permission, description: typeof permission.description === 'string' ? permission.description : '' })) : [],
    };
  }

  list(query: object): Observable<Pagination<RoleView>> { const params = viewQuery(query);
    const status = params.get('status');
    const sortBy = params.get('sortBy');
    return this.api.list({
      page: Number(params.get('page') ?? 1), limit: Number(params.get('limit') ?? 20), search: params.get('search') || undefined,
      status: status === String(RoleStatus.Active) ? true : status === String(RoleStatus.Deactive) ? false : undefined,
      sortBy: sortBy === 'name' || sortBy === 'slug' || sortBy === 'createdAt' || sortBy === 'updatedAt' ? sortBy : undefined,
      sortOrder: params.has('order') ? params.get('order') === 'acs' ? 'asc' : 'desc' : undefined,
    }).pipe(map(response => ({
      data: response.items.map(role => this.view(role)),
      meta: { total: response.meta.total, perPage: response.meta.limit, currentPage: response.meta.page, lastPage: response.meta.totalPages, firstPage: 1, firstPageUrl: '', lastPageUrl: '', nextPageUrl: '', previousPageUrl: null },
    })));
  }

  all(page = 1): Observable<RoleView[]> {
    return this.api.all(page).pipe(map(roles => roles.map(role => this.view(role))));
  }

  get(id: string | number) {
    return typeof id === 'string' ? this.api.get(id).pipe(map(role => this.view(role))) : throwError(() => new Error('شناسهٔ نقش باید UUID باشد.'));
  }

  create(body: RoleFormValue) {
    if (!body.slug) return throwError(() => new Error('نامک نقش الزامی است.'));
    if (body.permissions.length && !this.session.hasPermission('permissions.assign')) return throwError(() => new Error('مجوز تخصیص دسترسی ندارید.'));
    const slug = body.slug;
    const pending = this.pendingCreates.get(slug);
    const created = pending ? of(pending) : this.api.create({ name: body.name, slug, description: body.description || undefined, status: body.status === RoleStatus.Active }).pipe(map(role => this.view(role)));
    return created.pipe(
      tap(role => this.pendingCreates.set(slug, role)),
      switchMap(role => this.assign(role, body.permissions)),
      tap(() => this.pendingCreates.delete(slug)),
    );
  }

  update(id: string | number, body: Omit<RoleFormValue, 'status'> & { status?: RoleStatus }) {
    if (typeof id !== 'string') return throwError(() => new Error('شناسهٔ نقش باید UUID باشد.'));
    return this.get(id).pipe(switchMap(original => {
      const changes: UpdateRoleDto = {};
      if (body.name !== original.name) changes.name = body.name;
      if (!original.isSystem && body.slug !== undefined && body.slug !== original.slug) changes.slug = body.slug;
      if (body.description !== undefined && body.description !== original.description) changes.description = body.description;
      if (body.status !== undefined && body.status !== original.status) changes.status = body.status === RoleStatus.Active;
      const updated = Object.keys(changes).length ? this.api.update(id, changes).pipe(map(role => ({ ...this.view(role), permissions: original.permissions }))) : of(original);
      return updated.pipe(switchMap(role => this.assign(role, body.permissions)));
    }));
  }

  private assign(role: RoleView, requested: Array<string | number>): Observable<RoleView> {
    const current = role.permissions.map(permission => String(permission.id)).sort();
    const ids = [...new Set(requested.map(String))].sort();
    if (JSON.stringify(current) === JSON.stringify(ids)) return of(role);
    if (!this.session.hasPermission('permissions.assign')) return throwError(() => new Error('مجوز تخصیص دسترسی ندارید.'));
    if (typeof role.id !== 'string') return throwError(() => new Error('شناسهٔ نقش باید UUID باشد.'));
    return this.api.replacePermissions(role.id, ids).pipe(
      map(result => ({ ...role, permissions: result.permissions.map(permission => ({ ...permission, description: typeof permission.description === 'string' ? permission.description : '' })) })),
      switchMap(result => result.id === this.session.activeRole()?.id ? from(this.session.refreshAuthority()).pipe(map(() => result)) : of(result)),
    );
  }

  delete(id: string | number) {
    if (typeof id !== 'string') return throwError(() => new Error('شناسهٔ نقش باید UUID باشد.'));
    return this.get(id).pipe(switchMap(role => role.isSystem ? throwError(() => new Error('حذف نقش سیستمی مجاز نیست.')) : this.api.delete(id)));
  }
}
