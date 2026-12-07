import type { PrismaService } from '@/prisma/prisma.service';
import { PermissionResolver } from './permission-resolver.service';

function harness(slugs: string[] = []) {
  const findMany = jest.fn().mockResolvedValue(slugs.map((slug) => ({ permission: { slug } })));
  const prisma = { base: { rolePermission: { findMany } } } as unknown as PrismaService;
  return { resolver: new PermissionResolver(prisma), findMany };
}
describe('effective selected-role permissions', () => {
  it('returns a deterministic safe slug set without duplicating grants', async () => {
    const { resolver } = harness(['users.update', 'users.read', 'users.update']);
    expect([...(await resolver.getPermissionSlugs('selected-role'))]).toEqual([
      'users.read',
      'users.update',
    ]);
  });
  it('returns an empty set when the database has no usable grants', async () => {
    const { resolver } = harness();
    expect(await resolver.getPermissionSlugs('disabled-role')).toEqual(new Set());
  });
  it('resolves only active grants and an active selected role on every call', async () => {
    const { resolver, findMany } = harness(['users.read']);
    await resolver.getPermissionSlugs('selected-role');
    findMany.mockResolvedValueOnce([]);
    expect(await resolver.getPermissionSlugs('selected-role')).toEqual(new Set());
    expect(findMany).toHaveBeenLastCalledWith(
      expect.objectContaining({
        where: {
          roleId: 'selected-role',
          deletedAt: null,
          role: { deletedAt: null, status: true },
          permission: { deletedAt: null },
        },
      }),
    );
  });
});
