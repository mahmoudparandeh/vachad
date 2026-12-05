/**
 * Helper for nested relation filters.
 *
 * The soft-delete extension only narrows the **top-level** `where` of a query,
 * so relation filters inside `include`/`select` must exclude soft-deleted rows
 * explicitly. Use this helper so every nested filter looks the same and cannot
 * forget `deletedAt`:
 *
 * ```ts
 * prisma.client.role.findUnique({
 *   where: { id },
 *   select: {
 *     rolePermissions: {
 *       where: activeRelationWhere({ permission: activeRelationWhere() }),
 *       select: { permission: true },
 *     },
 *   },
 * });
 * ```
 *
 * The input object is never mutated.
 */
export function activeRelationWhere<T extends Record<string, unknown>>(
  where?: T,
): T & { deletedAt: null } {
  return { ...(where ?? {}), deletedAt: null } as T & { deletedAt: null };
}
