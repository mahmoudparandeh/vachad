/** The same whitespace set is used by reference_normalized_name in PostgreSQL. */
export function normalizeReferenceName(value: string): string {
  return value.replace(/\s+/gu, ' ').trim();
}

export function explicitBoolean(value: unknown): unknown {
  if (value === 'true') return true;
  if (value === 'false') return false;
  return value;
}

/** Only links records in this result; unmatched ancestors are never imported. */
export type ReferenceNode<T> = T & { children: ReferenceNode<T>[] };

export function referenceForest<T extends { id: string; parentId: string | null }>(
  items: T[],
): ReferenceNode<T>[] {
  type Node = ReferenceNode<T>;
  const nodes = new Map<string, Node>(items.map((item) => [item.id, { ...item, children: [] }]));
  const roots: Node[] = [];
  for (const node of nodes.values()) {
    const parent = node.parentId === null ? undefined : nodes.get(node.parentId);
    if (parent) parent.children.push(node);
    else roots.push(node);
  }
  return roots;
}
