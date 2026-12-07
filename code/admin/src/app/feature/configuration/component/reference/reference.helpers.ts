import type { ReferenceResponseDto, UpdateReferenceDto } from '../../../../core/api/generated-contracts';

/** Exclude self and descendants even when the backend's flat order is arbitrary. */
export function eligibleReferenceParents(items: ReferenceResponseDto[], id: string | null, activeOnly: boolean) {
  const excluded = new Set<string>(id ? [id] : []);
  let changed = true;
  while (changed) {
    changed = false;
    for (const item of items) {
      if (item.parentId && excluded.has(item.parentId) && !excluded.has(item.id)) {
        excluded.add(item.id);
        changed = true;
      }
    }
  }
  return items.filter((item) => !excluded.has(item.id) && (!activeOnly || item.status));
}

export function referenceChanges(original: ReferenceResponseDto, value: { name: string; status: boolean; parentId: string | null }): UpdateReferenceDto {
  return {
    ...(value.name.trim() !== original.name ? { name: value.name.trim() } : {}),
    ...(value.status !== original.status ? { status: value.status } : {}),
    ...(value.parentId !== original.parentId ? { parentId: value.parentId } : {}),
  };
}
