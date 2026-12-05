import type { INestApplication } from '@nestjs/common';
import { PrismaService } from '@/prisma/prisma.service';
import { createTestApp } from './create-test-app';
import { createDomainGraph } from './fixtures/domain.factory';
import { PermissionResolver } from '@modules/rbac/permission-resolver.service';

const models = [
  'user',
  'role',
  'permission',
  'rolePermission',
  'session',
  'refreshToken',
  'otpVerification',
  'authChallenge',
  'file',
] as const;
interface Delegate {
  findUnique(args: object): Promise<{ id: string; deletedAt: Date | null } | null>;
  findMany(args: object): Promise<unknown[]>;
  count(args: object): Promise<number>;
  updateMany(args: object): Promise<{ count: number }>;
  delete(args: object): Promise<unknown>;
}

describe('Soft deletion and reserved uniqueness (integration)', () => {
  let app: INestApplication;
  let prisma: PrismaService;
  beforeAll(async () => {
    app = await createTestApp();
    prisma = app.get(PrismaService);
  });
  afterAll(async () => {
    await app.close();
  });

  it.each(models)(
    'hides deleted %s in reads/counts/updates while base retains it',
    async (model) => {
      const graph = await createDomainGraph(prisma);
      const id = graph[model].id;
      const normal = prisma.client[model] as unknown as Delegate;
      const base = prisma.base[model] as unknown as Delegate;
      await normal.delete({ where: { id } });
      expect(await normal.findUnique({ where: { id } })).toBeNull();
      expect(await normal.findMany({ where: { id } })).toEqual([]);
      expect(await normal.count({ where: { id } })).toBe(0);
      expect(await normal.updateMany({ where: { id }, data: { updatedAt: new Date() } })).toEqual({
        count: 0,
      });
      expect((await base.findUnique({ where: { id } }))?.deletedAt).toBeInstanceOf(Date);
    },
  );

  it('does not let an explicit deletedAt filter bypass the normal client', async () => {
    const { user } = await createDomainGraph(prisma);
    await prisma.client.user.delete({ where: { id: user.id } });
    expect(
      await prisma.client.user.count({ where: { id: user.id, deletedAt: { not: null } } }),
    ).toBe(0);
  });

  it('rejects unsupported extended transactions before any write can escape rollback', async () => {
    const { user } = await createDomainGraph(prisma);
    await expect(
      prisma.client.$transaction(async (tx) => tx.user.delete({ where: { id: user.id } })),
    ).rejects.toThrow(/base/);
    expect(await prisma.client.user.findUnique({ where: { id: user.id } })).not.toBeNull();
  });

  it('rejects nested deletes that would bypass soft deletion', async () => {
    const graph = await createDomainGraph(prisma);
    await expect(
      prisma.client.role.update({
        where: { id: graph.role.id },
        data: { rolePermissions: { deleteMany: {} } },
      }),
    ).rejects.toThrow(/nested/);
    expect(
      await prisma.base.rolePermission.findUnique({ where: { id: graph.rolePermission.id } }),
    ).not.toBeNull();
  });

  it('documents the nested/base/raw gaps and filters deleted role grants explicitly', async () => {
    const graph = await createDomainGraph(prisma);
    await prisma.client.permission.delete({ where: { id: graph.permission.id } });
    const nested = await prisma.client.role.findUniqueOrThrow({
      where: { id: graph.role.id },
      include: { rolePermissions: { include: { permission: true } } },
    });
    expect(nested.rolePermissions[0]?.permission.deletedAt).toBeInstanceOf(Date);
    expect([...(await app.get(PermissionResolver).getPermissionSlugs(graph.role.id))]).toEqual([]);
    const raw = await prisma.base.$queryRaw<
      Array<{ deleted_at: Date | null }>
    >`SELECT deleted_at FROM permissions WHERE id = ${graph.permission.id}::uuid`;
    expect(raw[0]?.deleted_at).toBeInstanceOf(Date);
  });

  it('keeps national code, phone and role/permission slugs reserved after deletion', async () => {
    const graph = await createDomainGraph(prisma);
    await prisma.client.user.delete({ where: { id: graph.user.id } });
    await prisma.client.role.delete({ where: { id: graph.role.id } });
    await prisma.client.permission.delete({ where: { id: graph.permission.id } });
    await expect(
      prisma.base.user.create({
        data: {
          firstName: graph.user.firstName,
          lastName: graph.user.lastName,
          nationalCode: graph.user.nationalCode,
          phone: graph.user.phone,
          roleId: graph.role.id,
        },
      }),
    ).rejects.toMatchObject({ code: 'P2002' });
    await expect(
      prisma.base.role.create({ data: { name: `New ${graph.role.id}`, slug: graph.role.slug } }),
    ).rejects.toMatchObject({ code: 'P2002' });
    await expect(
      prisma.base.permission.create({
        data: { name: graph.permission.name, slug: graph.permission.slug },
      }),
    ).rejects.toMatchObject({ code: 'P2002' });
  });
});
