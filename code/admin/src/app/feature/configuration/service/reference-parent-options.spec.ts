import { buildReference } from '../../../core/testing/reference.factory';
import { eligibleReferenceParents } from './original-reference-adapter';

describe('گزینه‌های والد فرم‌های اصلی', () => {
  it('خود، فرزند، نواده و والد غیرفعال تازه را حذف می‌کند', () => {
    const current = { ...buildReference(), status: 1 };
    const child = { ...buildReference({ id: '01900000-0000-4000-8000-000000000302', parentId: current.id }), status: 1 };
    const descendant = { ...buildReference({ id: '01900000-0000-4000-8000-000000000303', parentId: child.id }), status: 1 };
    const inactive = { ...buildReference({ id: '01900000-0000-4000-8000-000000000304' }), status: 2 };
    const root = { ...buildReference({ id: '01900000-0000-4000-8000-000000000305' }), status: 1 };
    expect(eligibleReferenceParents([current, child, descendant, inactive, root], current)).toEqual([root]);
  });
  it('والد غیرفعال فعلی را برای ویرایش نام و بدون تغییر رابطه نگه می‌دارد', () => {
    const parent = { ...buildReference(), status: 2 };
    expect(eligibleReferenceParents([parent], { parentId: parent.id })).toEqual([parent]);
  });
});
