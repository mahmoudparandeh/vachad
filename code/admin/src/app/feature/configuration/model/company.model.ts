import { Action } from '../../../core/model/action';
import { BaseDto, BaseSearchRequest } from '../../../core/model/base';
import { UserDto } from '../../user/model/user.model';
import { CompanyLevel } from './company.const';
import { CompanyStatus } from './company.enum';

export type CompanyLevelType = 1 | 2 | 3 | 4;

export interface CompanyRepresentative {
  id: string | number;
  name: string;
  lastName: string;
  avatar: string | null;
  mobileNumber?: string;
  nationalId?: string;
}

export interface CompanyDto extends Omit<BaseDto, 'id'> {
  id: string | number;
  name: string;
  phoneNumber: string;
  status: CompanyStatus;
  parentId: string | number | null;
  parent: CompanyDto | null;
  type: CompanyLevelType;
  members: CompanyRepresentative[];
}

export interface CompanyColumnDto {
  id: number;
  title: string; // e.g. "L1"
  total?: number; // server-side total; falls back to companies.length
  companies: CompanyDto[];
}

export interface CompanyActionEvent {
  action: Action;
  company: CompanyDto;
}

export interface CompanyFormValue {
  id?: string | number;
  type: CompanyLevel;
  name: string;
  phoneNumber: string;
  parentId: string | number | null;
  status: CompanyStatus;
  members: CompanyRepresentative[];
}

export interface CompanyRequest extends BaseSearchRequest {
  phoneNumber?: string;
  status?: CompanyStatus;
  parentId?: Array<string | number>;
  representatives?: Array<string | number>;
}
