import { inject, Service } from '@angular/core';
import { Gateway } from '../api/gateway';
import { Session } from '../auth/session';
import { readPath } from '../api/schema-tools';
import { resources } from './catalog';
import {contracts} from '../api/contract.gen';
import {editorFields} from './editor-schema';
import type { OperationName } from '../api/contract.gen';
export interface LookupOption {
  value: string;
  label: string;
}
@Service()
export class Options {
  private readonly gateway = inject(Gateway);
  private readonly session = inject(Session);
  async forResource(resourceKey: string): Promise<Record<string, readonly LookupOption[]>> {
    const result: Record<string, readonly LookupOption[]> = {};
    const resource = resources.find((item) => item.key === resourceKey);
    const needed=new Set(resource?[
      ...contracts[resource.list].query.map(parameter=>parameter.name),
      ...editorFields(resource.create?contracts[resource.create].body??{}:{}).map(field=>field.key.split('.').at(-1)),
      ...editorFields(resource.update?contracts[resource.update].body??{}:{}).map(field=>field.key.split('.').at(-1)),
    ]:[]);
    const load = async (
      key: string,
      permission: string,
      operation: OperationName,
      paged = false,
    ) => {
      if (!needed.has(key)||!this.session.can(permission)) return;
      const rows: unknown[] = [];
      let page = 1;
      let pages = 1;
      do {
        const response = await this.gateway.dynamic(operation, {
          query: paged ? { page, limit: 100 } : undefined,
        });
        const data = readPath(response, 'data');
        const items = Array.isArray(data) ? data : readPath(data, 'items');
        if (Array.isArray(items)) rows.push(...items);
        pages = paged ? Number(readPath(data, 'meta.totalPages') ?? 1) : 1;
        page++;
      } while (page <= pages);
      result[key] = rows.map((item) => ({
        value: String(readPath(item, 'id') ?? ''),
        label: String(
          readPath(item, 'name') ??
            [
              readPath(item, 'person.firstName') ?? readPath(item, 'firstName'),
              readPath(item, 'person.lastName') ?? readPath(item, 'lastName'),
              readPath(item, 'personnelCode'),
            ]
              .filter(Boolean)
              .join(' '),
        ),
      }));
    };
    await Promise.all([
      load('companyId', 'companies.read', 'getApiV1AdminCompaniesAll'),
      load('cityId', 'cities.read', 'getApiV1AdminCitiesAll'),
      load('unitId', 'units.read', 'getApiV1AdminUnitsAll'),
      load('positionId', 'positions.read', 'getApiV1AdminPositionsAll'),
      load('fieldId', 'fields.read', 'getApiV1AdminFieldsAll'),
      load('roleIds', 'roles.read', 'getApiV1AdminRoles', true),
      load('representatives', 'users.read', 'getApiV1AdminUsers', true),
      resourceKey === 'personnel-companions'
        ? load('parentId', 'personnel.read', 'getApiV1AdminPersonnel', true)
        : Promise.resolve(),
    ]);
    result['roleId'] = result['roleIds'] ?? [];
    result['userIds'] = result['representatives'] ?? [];
    if (resource && ['cities', 'units', 'positions', 'fields', 'companies'].includes(resourceKey)) {
      await load(
        'parentId',
        resource.permission,
        resourceKey === 'companies'
          ? 'getApiV1AdminCompaniesAll'
          : `getApiV1Admin${resourceKey === 'cities' ? 'Cities' : resourceKey === 'units' ? 'Units' : resourceKey === 'positions' ? 'Positions' : 'Fields'}All`,
      );
    }
    return result;
  }
}
