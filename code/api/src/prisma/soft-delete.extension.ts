import { Prisma, type PrismaClient } from '@/generated/prisma/client';

/**
 * Models that carry `deletedAt`. The extension must not touch models without
 * that column, otherwise every query would fail.
 */
const SOFT_DELETE_MODELS: ReadonlySet<string> = new Set<string>([
  'User',
  'Role',
  'Permission',
  'RolePermission',
  'UserRole',
  'Session',
  'RefreshToken',
  'OtpVerification',
  'AuthChallenge',
  'File',
  'City',
  'Unit',
  'Position',
  'Field',
  'Company',
  'CompanyRepresentative',
  'Person',
  'WebsiteUser',
  'PersonnelProfile',
  'PersonnelCompanion',
  'PersonRelationship',
  'SmsBatch',
  'SmsLog',
  'SmsAttempt',
]);

/** Operations whose top-level `where` must be narrowed to active rows. */
const FILTERED_OPERATIONS: ReadonlySet<string> = new Set<string>([
  'findMany',
  'findFirst',
  'findFirstOrThrow',
  'findUnique',
  'findUniqueOrThrow',
  'count',
  'aggregate',
  'groupBy',
  'update',
  'updateMany',
]);

interface ArgsWithWhere {
  where?: Record<string, unknown>;
  [key: string]: unknown;
}

interface SoftDeleteDelegate {
  update(args: {
    where: Record<string, unknown>;
    data: Record<string, unknown>;
  }): Prisma.PrismaPromise<unknown>;
  updateMany(args: {
    where: Record<string, unknown>;
    data: Record<string, unknown>;
  }): Prisma.PrismaPromise<{ count: number }>;
}

function getDelegate(client: unknown, model: string): SoftDeleteDelegate | undefined {
  const delegateName = model.charAt(0).toLowerCase() + model.slice(1);
  const delegate = (client as Record<string, unknown>)[delegateName];
  return delegate as SoftDeleteDelegate | undefined;
}

/**
 * Always enforces active rows. Privileged deleted-row queries must use base.
 */
function withActiveWhere(where: Record<string, unknown> | undefined): Record<string, unknown> {
  return { ...(where ?? {}), deletedAt: null };
}

function assertNoNestedWrites(value: unknown): void {
  if (!value || typeof value !== 'object') return;
  if (Array.isArray(value)) {
    value.forEach(assertNoNestedWrites);
    return;
  }
  for (const [key, child] of Object.entries(value)) {
    if (
      [
        'create',
        'createMany',
        'connect',
        'connectOrCreate',
        'set',
        'disconnect',
        'delete',
        'deleteMany',
        'update',
        'updateMany',
        'upsert',
      ].includes(key)
    ) {
      throw new Error(
        'Unsupported nested relation write; use base in an explicitly filtered transaction',
      );
    }
    assertNoNestedWrites(child);
  }
}

/**
 * Centralised soft delete.
 *
 * Covered (top level, `PrismaService.client` only):
 *   - reads: findMany/findFirst/findFirstOrThrow/findUnique/findUniqueOrThrow
 *     count/aggregate/groupBy receive `deletedAt: null`;
 *   - writes: update/updateMany only match active rows;
 *   - delete/deleteMany become update/updateMany setting `deletedAt`.
 *
 * Deliberately NOT covered (see doc/14-database-models.md):
 *   - create/createMany; upsert and nested writes are rejected on this client;
 *   - nested reads (callers explicitly filter or map relation targets);
 *   - raw SQL (`$queryRaw`/`$executeRaw`) and `PrismaService.base`;
 *   - operations executed outside the extended client.
 * Transactions must use base.$transaction with explicit active filters.
 */
export const softDeleteExtension = Prisma.defineExtension((client) =>
  client.$extends({
    name: 'softDelete',
    query: {
      $allModels: {
        async $allOperations({ model, operation, args, query }) {
          if (!SOFT_DELETE_MODELS.has(model)) {
            return query(args);
          }

          const typedArgs = args as ArgsWithWhere;
          if (operation === 'upsert') throw new Error('Use base for explicitly authorised upsert');
          assertNoNestedWrites(typedArgs['data']);

          if (operation === 'delete' || operation === 'deleteMany') {
            const delegate = getDelegate(client, model);
            if (!delegate) {
              return query(args);
            }
            const where = withActiveWhere(typedArgs.where);
            const data = { deletedAt: new Date() };
            return operation === 'delete'
              ? delegate.update({ ...typedArgs, where, data })
              : delegate.updateMany({ ...typedArgs, where, data });
          }

          if (FILTERED_OPERATIONS.has(operation)) {
            return query({
              ...typedArgs,
              where: withActiveWhere(typedArgs.where),
            });
          }

          return query(args);
        },
      },
    },
  }),
);

export function createExtendedClient(base: PrismaClient) {
  const extended = base.$extends(softDeleteExtension);
  // Prisma query extensions cannot safely switch delete -> update on an
  // interactive transaction's scoped client. Fail before opening one instead
  // of letting a rewritten delete escape rollback through the captured client.
  return new Proxy(extended, {
    get(target, property, receiver) {
      if (property === '$transaction')
        return (..._args: unknown[]) =>
          Promise.reject(
            new Error('Use base.$transaction with explicit active filters and soft-delete updates'),
          );
      return Reflect.get(target, property, receiver) as unknown;
    },
  });
}

export type ExtendedPrismaClient = ReturnType<typeof createExtendedClient>;
