import type { ReferenceResponseDto, ReferenceListResponseDto } from '../api/generated-contracts';

export const buildReference = (overrides: Partial<ReferenceResponseDto> = {}): ReferenceResponseDto => ({
  id: '01900000-0000-4000-8000-000000000101', name: 'مرجع آزمایشی', status: true,
  parentId: null, createdAt: '2026-12-01T00:00:00.000Z', updatedAt: '2026-12-01T00:00:00.000Z', ...overrides,
});

export const buildReferencePage = (items = [buildReference()]): ReferenceListResponseDto => ({
  items, meta: { page: 1, limit: 20, total: items.length, totalPages: 1 },
});

export const buildEnvelope = <T>(data: T) => ({ success: true, message: '', data });
