import { activeRelationWhere } from './soft-delete.helpers';

describe('activeRelationWhere', () => {
  it('only adds the soft-delete filter when no conditions are given', () => {
    expect(activeRelationWhere()).toEqual({ deletedAt: null });
  });

  it('keeps existing conditions and adds the soft-delete filter', () => {
    expect(activeRelationWhere({ roleId: 'role-1' })).toEqual({
      roleId: 'role-1',
      deletedAt: null,
    });
  });

  it('does not mutate the input object', () => {
    const where = { roleId: 'role-1' };

    activeRelationWhere(where);

    expect(where).toEqual({ roleId: 'role-1' });
  });
});
