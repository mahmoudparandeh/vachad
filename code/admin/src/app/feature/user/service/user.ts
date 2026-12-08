import { viewQuery } from '../../../core/state/view-query';
import { inject, Service } from '@angular/core';
import { map, of, switchMap } from 'rxjs';
import type { UpdateUnifiedUserDto, UpdateUserInputDto, UserResponseDto } from '../../../core/api/generated-contracts';
import { UsersApiService } from '../../../core/people/users-api.service';
import { SessionService } from '../../../core/service/session.service';
import { UserView, UserFormValue } from '../model/user.model';
import { identityChanges, identityInput, originalPagination, originalPerson, uuid } from './original-person-adapter';

@Service()
export class UserService {
  private readonly api = inject(UsersApiService);
  private readonly session = inject(SessionService);

  private view(item: UserResponseDto): UserView {
    return { ...originalPerson(item.person), id: item.id, companyId: null, avatar: item.avatar?.url ?? null, avatarFileId: item.avatar?.id ?? null, status: null, createdAt: item.createdAt, updatedAt: item.updatedAt, personnelCode: null, unitId: null, positionId: null, cityId: null, orgStatus: null, rejectReason: null, parentId: null, relationWithParent: null, whitedUntil: null, company: null, roles: item.roles.map(role => ({ ...role, status: undefined, permissions: [], createdAt: '', updatedAt: null })), relativesCount: 0, isAdmin: item.status === 'ACTIVE', city: null, unit: null, position: null, gender: null, deleted: !!item.deletedAt };
  }
  list(query: object) { const params = viewQuery(query);
    const status = params.get('isAdmin');
    const roleIds = params.getAll('roleIds') ?? params.getAll('roleIds[]');
    const sortBy = params.get('sortBy') === 'name' ? 'firstName' : params.get('sortBy');
    return this.api.list({
      page: Number(params.get('page') ?? 1), limit: Number(params.get('limit') ?? 20), search: params.get('search') || undefined,
      status: status === 'true' ? 'ACTIVE' : status === 'false' ? 'INACTIVE' : undefined, roleId: roleIds?.length === 1 ? uuid(roleIds[0]) : undefined, deleted: 'exclude',
      sortBy: sortBy === 'createdAt' || sortBy === 'firstName' || sortBy === 'lastName' || sortBy === 'status' ? sortBy : undefined,
      sortOrder: params.has('order') ? params.get('order') === 'acs' ? 'asc' : 'desc' : undefined,
    }).pipe(map(result => ({ data: result.items.map(item => this.view(item)), meta: originalPagination(result.meta) })));
  }
  get(id: string | number) { return this.api.get(uuid(id)).pipe(map(item => this.view(item))); }
  delete(id: string | number) { return this.api.delete(uuid(id)); }
  create(body: UserFormValue) {
    return this.api.create({ person: identityInput(body), user: { roleIds: body.roleIds.map(uuid), status: body.isAdmin ? 'ACTIVE' : 'INACTIVE', ...(body.avatarFileId ? { avatarFileId: body.avatarFileId } : {}) } }).pipe(map(item => this.view(item)));
  }
  update(id: string | number, body: UserFormValue) {
    return this.api.get(uuid(id)).pipe(switchMap(original => {
      const person = identityChanges(body, original.person, this.session.hasPermission('persons.update'));
      const user: UpdateUserInputDto = {};
      if (JSON.stringify(body.roleIds.map(uuid).sort()) !== JSON.stringify(original.roles.map(role => role.id).sort())) user.roleIds = body.roleIds.map(uuid);
      if (this.session.hasPermission('users.change-status') && !!body.isAdmin !== (original.status === 'ACTIVE')) user.status = body.isAdmin ? 'ACTIVE' : 'INACTIVE';
      if (body.avatarFileId !== undefined && body.avatarFileId !== (original.avatar?.id ?? null)) user.avatarFileId = body.avatarFileId;
      const changes: UpdateUnifiedUserDto = { ...(person ? { person } : {}), ...(Object.keys(user).length ? { user } : {}) };
      return Object.keys(changes).length ? this.api.update(original.id, changes).pipe(map(item => this.view(item))) : of(this.view(original));
    }));
  }
}
