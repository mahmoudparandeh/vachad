import type { BaseSearchRequest } from '../../../core/model/base';
import { EMPTY_USER_FORM } from '../../../core/people/user-form.model';

export const EMPTY_VALUE = EMPTY_USER_FORM;

export const USER_FORM_ID = 'user-form';
export const ROLE_LIST_STORE_ID = 'user-form-roles';
export const ROLE_LIST_PARAMS: BaseSearchRequest = { page: 1, limit: 100 };
