import { buildReference } from '../../../../core/testing/reference.factory';
import { eligibleReferenceParents, referenceChanges } from './reference.helpers';

describe('reference form relationships and PATCH', () => {
  it('excludes self and arbitrarily ordered descendants from parent choices', () => {
    const root = buildReference();
    const child = buildReference({ id: '01900000-0000-4000-8000-000000000102', parentId: root.id });
    const grandchild = buildReference({ id: '01900000-0000-4000-8000-000000000103', parentId: child.id });
    const independent = buildReference({ id: '01900000-0000-4000-8000-000000000104' });
    expect(eligibleReferenceParents([grandchild, independent, child, root], root.id, false)).toEqual([independent]);
  });

  it('offers only active parents for an active record', () => {
    const active = buildReference();
    const inactive = buildReference({ id: '01900000-0000-4000-8000-000000000102', status: false });
    expect(eligibleReferenceParents([active, inactive], null, true)).toEqual([active]);
    expect(eligibleReferenceParents([active, inactive], null, false)).toEqual([active, inactive]);
  });

  it('omits unchanged values including parent when changing only the name', () => {
    const item = buildReference();
    expect(referenceChanges(item, { ...item, name: ' نام تازه ' })).toEqual({ name: 'نام تازه' });
    expect(referenceChanges(item, item)).toEqual({});
  });

  it('sends false and explicit null when status changes and parent is cleared', () => {
    const item = buildReference({ parentId: '01900000-0000-4000-8000-000000000102' });
    expect(referenceChanges(item, { ...item, status: false, parentId: null })).toEqual({ status: false, parentId: null });
  });
});
