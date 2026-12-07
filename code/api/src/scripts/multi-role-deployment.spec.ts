import { assertRolePreservation, type RoleSnapshot } from './multi-role-deployment';

function snapshot(overrides: Partial<RoleSnapshot> = {}): RoleSnapshot {
  return {
    tables: {
      users: [{ id: 'user-id', hash: 'original-user' }],
      sessions: [{ id: 'session-id', hash: 'original-session' }],
      refresh_tokens: [{ id: 'refresh-id', hash: 'original-refresh' }],
    },
    assignments: [{ userId: 'user-id', roleId: 'role-id' }],
    ...overrides,
  };
}
describe('multi-role preservation gate', () => {
  it('permits additive join records without changing the original account or authentication rows', () => {
    const before = snapshot();
    const after = snapshot({
      tables: { ...before.tables, user_roles: [{ id: 'new-link', hash: 'new-assignment' }] },
    });
    expect(() => assertRolePreservation(before, after)).not.toThrow();
  });
  it.each(['users', 'sessions', 'refresh_tokens'])(
    'rejects an original %s row mutation',
    (table) => {
      const before = snapshot();
      const after = snapshot({
        tables: {
          ...before.tables,
          [table]: [{ id: before.tables[table]![0]!.id, hash: 'mutated' }],
        },
      });
      expect(() => assertRolePreservation(before, after)).toThrow('PRESERVATION_MISMATCH');
    },
  );
});
