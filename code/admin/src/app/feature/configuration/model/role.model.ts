import { Action } from '../../../core/model/action';
import { BaseSearchRequest } from '../../../core/model/base';
import { RoleStatus } from './role.enum';
import type { PermissionResponseDto, RoleResponseDto } from '../../../core/api/generated-contracts';

export interface RoleView extends Omit<RoleResponseDto, 'id' | 'status' | 'description' | 'slug' | 'isSystem'> {
  id: string | number;
  name: string;
  slug?: string;
  description?: string;
  isSystem?: boolean;
  status: RoleStatus | undefined;
  frontendLoginAllowed?: boolean;
  adminPanelLoginAllowed?: boolean;
  permissions: PermissionView[];
}

export type PermissionView = Pick<PermissionResponseDto, 'id' | 'name' | 'slug'> & { description: string };

export interface RoleActionEvent {
  action: Action;
  role: RoleView;
}

export interface RoleFormValue {
  id?: string | number;
  name: string;
  slug?: string;
  description?: string;
  isSystem?: boolean;
  status: RoleStatus;
  frontendLoginAllowed: boolean;
  adminPanelLoginAllowed: boolean;
  permissions: Array<string | number>;
}

export interface RoleRequest extends BaseSearchRequest {
  status?: RoleStatus;
}
