import { Action } from '../../../core/model/action';
import { BaseDto, BaseSearchRequest } from '../../../core/model/base';
import { RoleStatus } from './role.enum';

export interface RoleDto extends Omit<BaseDto, 'id'> {
  id: string | number;
  name: string;
  slug?: string;
  description?: string;
  isSystem?: boolean;
  status: RoleStatus | undefined;
  frontendLoginAllowed?: boolean;
  adminPanelLoginAllowed?: boolean;
  permissions: PermissionDto[];
}

export interface PermissionDto {
  id: string | number;
  name: string;
  description: string;
}

export interface RoleActionEvent {
  action: Action;
  role: RoleDto;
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
