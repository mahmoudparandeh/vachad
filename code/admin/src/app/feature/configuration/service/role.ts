import { HttpParams } from '@angular/common/http';
import { inject, Service } from '@angular/core';
import { from, map, Observable, of, switchMap, tap, throwError } from 'rxjs';
import type { RoleDetailResponseDto, RoleResponseDto, UpdateRoleDto } from '../../../core/api/generated-contracts';
import { Pagination } from '../../../core/model/pagination';
import { AccessControlService } from '../../../core/service/access-control.service';
import { SessionService } from '../../../core/service/session.service';
import { RoleDto, RoleFormValue } from '../model/role.model';
import { RoleStatus } from '../model/role.enum';
import { clearOnSessionChange } from '../../../core/util/session-scope';

@Service()
export class RoleService {
  private readonly api = inject(AccessControlService);
  private readonly session = inject(SessionService);
  private readonly pendingCreates = new Map<string, RoleDto>();

  constructor() { clearOnSessionChange(() => this.pendingCreates.clear()); }

  private view(role: RoleResponseDto | RoleDetailResponseDto): RoleDto {
    return {
      ...role, description: typeof role.description === 'string' ? role.description : '',
      status: role.status ? RoleStatus.Active : RoleStatus.Deactive, frontendLoginAllowed: undefined, adminPanelLoginAllowed: undefined,
      permissions: 'permissions' in role ? role.permissions.map(permission => ({ id: permission.id, name: permission.slug, description: typeof permission.description === 'string' ? permission.description : permission.name })) : [],
    };
  }

  list(params: HttpParams): Observable<Pagination<RoleDto>> {
    return this.api.list({ page: Number(params.get('page') ?? 1), limit: Number(params.get('limit') ?? 20), search: params.get('search') || undefined }).pipe(map(response => ({
      data: response.items.map(role => this.view(role)),
      meta: { total: response.meta.total, perPage: response.meta.limit, currentPage: response.meta.page, lastPage: response.meta.totalPages, firstPage: 1, firstPageUrl: '', lastPageUrl: '', nextPageUrl: '', previousPageUrl: null },
    })));
  }

  all(page = 1): Observable<RoleDto[]> {
    return this.api.list({ page, limit: 100 }).pipe(switchMap(response => {
      const rows = response.items.map(role => this.view(role));
      return page < response.meta.totalPages ? this.all(page + 1).pipe(map(next => [...rows, ...next])) : of(rows);
    }));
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

  private assign(role: RoleDto, requested: Array<string | number>): Observable<RoleDto> {
    const current = role.permissions.map(permission => String(permission.id)).sort();
    const ids = [...new Set(requested.map(String))].sort();
    if (JSON.stringify(current) === JSON.stringify(ids)) return of(role);
    if (!this.session.hasPermission('permissions.assign')) return throwError(() => new Error('مجوز تخصیص دسترسی ندارید.'));
    if (typeof role.id !== 'string') return throwError(() => new Error('شناسهٔ نقش باید UUID باشد.'));
    return this.api.replacePermissions(role.id, ids).pipe(
      map(result => ({ ...role, permissions: result.permissions.map(permission => ({ id: permission.id, name: permission.slug, description: permission.name })) })),
      switchMap(result => result.id === this.session.activeRole()?.id ? from(this.session.refreshAuthority()).pipe(map(() => result)) : of(result)),
    );
  }

  delete(id: string | number) {
    if (typeof id !== 'string') return throwError(() => new Error('شناسهٔ نقش باید UUID باشد.'));
    return this.get(id).pipe(switchMap(role => role.isSystem ? throwError(() => new Error('حذف نقش سیستمی مجاز نیست.')) : this.api.delete(id)));
  }
}
