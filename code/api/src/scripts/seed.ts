/**
 * Idempotent database seed.
 *
 * - upserts the stable permissions and system roles from rbac.constants.ts;
 * - rewrites the permission set of system roles to exactly the definitions;
 * - provisions the initial administrator from ADMIN_* environment variables.
 * - inserts missing root reference names without modifying reserved records.
 *
 * No password is hardcoded: ADMIN_PASSWORD must be provided explicitly and the
 * administrator is skipped when it is empty. Safe to run on every deploy.
 */
import 'dotenv/config';

import { PrismaPg } from '@prisma/adapter-pg';
import { hash } from 'bcryptjs';

import {
  PERMISSION_DEFINITIONS,
  ROLE_DEFINITIONS,
  SUPER_ADMIN_ROLE_SLUG,
} from '@common/constants/rbac.constants';
import { isValidIranianNationalCode } from '@common/utils/national-code';
import { isValidIranianPhone, normalizeIranianPhone } from '@common/utils/phone';
import { PrismaClient, Prisma } from '@/generated/prisma/client';
import { normalizeNationalCode } from '@common/utils/national-code';
import { seedReferenceData } from './reference-data.seed';
import { seedCompanyData } from './company-data.seed';

function write(message: string): void {
  process.stdout.write(`${message}\n`);
}

function toHashRounds(value: string | undefined): number {
  const parsed = Number.parseInt(value ?? '', 10);
  return Number.isNaN(parsed) ? 12 : Math.min(Math.max(parsed, 4), 15);
}

async function seedRbac(prisma: Prisma.TransactionClient): Promise<Map<string, string>> {
  const permissionIds = new Map<string, string>();

  for (const definition of PERMISSION_DEFINITIONS) {
    const permission = await prisma.permission.upsert({
      where: { slug: definition.slug },
      create: {
        slug: definition.slug,
        name: definition.name,
        description: definition.description,
      },
      update: {
        name: definition.name,
        description: definition.description,
        deletedAt: null,
      },
      select: { id: true, slug: true },
    });
    permissionIds.set(permission.slug, permission.id);
  }

  const roleIds = new Map<string, string>();

  for (const definition of ROLE_DEFINITIONS) {
    const role = await prisma.role.upsert({
      where: { slug: definition.slug },
      create: {
        slug: definition.slug,
        name: definition.name,
        description: definition.description,
        status: true,
      },
      update: {
        name: definition.name,
        description: definition.description,
        deletedAt: null,
      },
      select: { id: true, slug: true },
    });
    roleIds.set(role.slug, role.id);

    const desiredPermissionIds = definition.permissionSlugs
      .map((slug) => permissionIds.get(slug))
      .filter((id): id is string => id !== undefined);

    for (const permissionId of desiredPermissionIds) {
      await prisma.rolePermission.upsert({
        where: { roleId_permissionId: { roleId: role.id, permissionId } },
        create: { roleId: role.id, permissionId },
        update: { deletedAt: null },
      });
    }

    // System roles are fully managed by this seed: remove grants that are no
    // longer part of the definition so revoked permissions do not linger.
    await prisma.rolePermission.updateMany({
      where: {
        roleId: role.id,
        permissionId: { notIn: desiredPermissionIds },
        deletedAt: null,
      },
      data: { deletedAt: new Date() },
    });
  }

  write(
    `[seed] RBAC ready (${PERMISSION_DEFINITIONS.length} permissions, ${ROLE_DEFINITIONS.length} system roles)`,
  );

  return roleIds;
}

async function seedAdministrator(
  prisma: Prisma.TransactionClient,
  roleIds: Map<string, string>,
): Promise<void> {
  const rawPhone = process.env.ADMIN_PHONE?.trim() ?? '';
  const rawNationalCode = process.env.ADMIN_NATIONAL_CODE?.trim() ?? '';
  const password = process.env.ADMIN_PASSWORD ?? '';

  if (!rawPhone || !rawNationalCode || password.trim().length === 0) {
    write('[seed] ADMIN_* not fully configured; skipping administrator provisioning');
    return;
  }

  if (!isValidIranianPhone(rawPhone)) {
    write('[seed] ADMIN_PHONE is not a valid Iranian mobile number; skipping administrator');
    return;
  }

  if (!isValidIranianNationalCode(rawNationalCode)) {
    write('[seed] ADMIN_NATIONAL_CODE is invalid; skipping administrator');
    return;
  }

  if (
    password.length < Number(process.env.PASSWORD_MIN_LENGTH ?? 8) ||
    Buffer.byteLength(password) > 72
  ) {
    throw new Error('ADMIN_PASSWORD must satisfy PASSWORD_MIN_LENGTH and the 72-byte maximum');
  }

  const roleId = roleIds.get(SUPER_ADMIN_ROLE_SLUG);
  if (!roleId) {
    throw new Error('super-admin role was not seeded');
  }

  const phone = normalizeIranianPhone(rawPhone);
  const nationalCode = normalizeNationalCode(rawNationalCode);
  const firstName = process.env.ADMIN_FIRST_NAME?.trim() || 'مدیر';
  const lastName = process.env.ADMIN_LAST_NAME?.trim() || 'سامانه';

  const person = await prisma.person.findFirst({ where: { OR: [{ phone }, { nationalCode }] } });
  const existing = person
    ? await prisma.user.findUnique({
        where: { personId: person.id },
        include: { roles: { where: { deletedAt: null, role: { deletedAt: null } } } },
      })
    : null;

  if (existing) {
    if (
      person?.phone !== phone ||
      person?.nationalCode !== nationalCode ||
      !existing.roles.some((link) => link.roleId === roleId) ||
      existing.deletedAt ||
      person?.deletedAt
    ) {
      throw new Error(
        'Administrator identity is already reserved; seed never elevates or restores an existing user',
      );
    }
    write('[seed] administrator already exists (credentials and state untouched)');
    return;
  }

  const passwordHash = await hash(password, toHashRounds(process.env.PASSWORD_HASH_ROUNDS));

  if (
    person &&
    (person.deletedAt ||
      person.nationalCode !== nationalCode ||
      person.phone !== phone ||
      person.firstName !== firstName ||
      person.lastName !== lastName)
  )
    throw new Error('Administrator identity is already reserved; seed never overwrites a Person');
  const identity =
    person ?? (await prisma.person.create({ data: { firstName, lastName, nationalCode, phone } }));

  await prisma.user.create({
    data: {
      personId: identity.id,
      password: passwordHash,
      roles: { create: { roleId } },
    },
  });

  write('[seed] administrator created');
}

async function main(): Promise<void> {
  const connectionString = process.env.DATABASE_URL;
  if (!connectionString) {
    throw new Error('DATABASE_URL is required to run the seed');
  }

  const prisma = new PrismaClient({
    adapter: new PrismaPg({ connectionString }),
  });

  try {
    const reports = await prisma.$transaction(
      async (tx) => {
        const roleIds = await seedRbac(tx);
        await seedAdministrator(tx, roleIds);
        const references = await seedReferenceData(tx);
        const companies = await seedCompanyData(tx);
        return { references, companies };
      },
      { timeout: 30000, isolationLevel: Prisma.TransactionIsolationLevel.ReadCommitted },
    );
    for (const report of reports.references) {
      write(
        `[seed] ${report.model}: raw=${report.raw} unique=${report.unique} inserted=${report.inserted} existing=${report.existing.length} deleted=${report.deleted.length} deduplicated=${report.duplicates.length}`,
      );
      if (report.existing.length)
        write(`[seed] existing ${report.model}: ${JSON.stringify(report.existing)}`);
      if (report.deleted.length)
        write(`[seed] reserved deleted ${report.model}: ${JSON.stringify(report.deleted)}`);
      if (report.duplicates.length)
        write(`[seed] duplicate ${report.model} inputs: ${JSON.stringify(report.duplicates)}`);
    }
    const companies = reports.companies;
    write(
      `[seed] companies: raw=${companies.raw} inserted=${companies.inserted} existing=${companies.existing.length} deleted=${companies.deleted.length} skipped=${companies.skipped.length}`,
    );
    if (companies.deleted.length)
      write(`[seed] reserved deleted companies: ${JSON.stringify(companies.deleted)}`);
    if (companies.skipped.length)
      write(`[seed] skipped companies: ${JSON.stringify(companies.skipped)}`);
  } finally {
    await prisma.$disconnect();
  }
}

main().catch((error: unknown) => {
  process.stderr.write(
    `[seed] failed: ${error instanceof Error && /^(ADMIN_PASSWORD|Administrator identity)/.test(error.message) ? error.message : 'Database or configuration failure'}\n`,
  );
  process.exitCode = 1;
});
