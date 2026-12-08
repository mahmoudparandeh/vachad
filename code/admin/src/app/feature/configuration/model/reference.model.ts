import type { ReferenceResponseDto } from '../../../core/api/generated-contracts';

/** Numeric status and expanded parent are presentation needs of the original forms. */
export interface ReferenceView extends Omit<ReferenceResponseDto, 'status' | 'updatedAt'> {
  status: number;
  updatedAt: ReferenceResponseDto['updatedAt'] | null;
  parent: ReferenceView | null;
}
export interface ReferenceFormValue {
  id?: string;
  name: string;
  status: number;
  parentId: string | null;
  parent: ReferenceView | null;
}
