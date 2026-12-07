import { RoleRequest } from '../../configuration/model/role.model';
import { UserFormValue } from './user.model';

export const EMPTY_VALUE: UserFormValue = {
  name: '',
  lastName: '',
  mobileNumber: '',
  nationalId: '',
  avatar: null,
  isAdmin: true,
  roleIds: [],
};

export const USER_FORM_ID = 'user-form';
export const ROLE_LIST_STORE_ID = 'user-form-roles';
export const ROLE_LIST_PARAMS: RoleRequest = { page: 1, limit: 100 };
