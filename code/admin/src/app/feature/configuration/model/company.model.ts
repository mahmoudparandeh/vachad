import { Action } from '../../../core/model/action';
import type { CompanyResponseDto } from '../../../core/api/generated-contracts';
import { BaseSearchRequest } from '../../../core/model/base';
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

export interface CompanyView extends Pick<CompanyResponseDto, 'name' | 'createdAt'> {
  updatedAt: CompanyResponseDto['updatedAt'] | null;
  id: string | number;
  name: string;
  phoneNumber: string;
  status: CompanyStatus;
  parentId: string | number | null;
  parent: CompanyView | null;
  type: CompanyLevelType;
  members: CompanyRepresentative[];
}

export interface CompanyColumnView {
  id: number;
  title: string; // e.g. "L1"
  total?: number; // server-side total; falls back to companies.length
  companies: CompanyView[];
}

export interface CompanyActionEvent {
  action: Action;
  company: CompanyView;
}

export interface CompanyFormValue {
  id?: string | number;
  type: CompanyLevelType;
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
