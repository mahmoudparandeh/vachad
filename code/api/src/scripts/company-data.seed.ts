import { randomInt } from 'node:crypto';
import { CompanyType, type Prisma } from '@/generated/prisma/client';
import { lockCompanies } from '@modules/companies/company-transaction';

/** Legacy numbers are local topology keys only; they are never persisted. */
export type CompanySeedInput = readonly [
  legacyId: number,
  name: string,
  legacyParentId: number | null,
];
export const COMPANY_SEED_DATA: readonly CompanySeedInput[] = [
  [1, 'گندله سازی', null],
  [29, 'فولاد سازی', null],
  [43, 'چادرملو', null],
  [54, 'تست اکرم زاده', null],
  [55, 'بهین آفرین رهیار', null],
  [56, 'آسان خریدی‌ها', null],
  [58, 'ارفع', null],
  [62, 'غدیر ایرانیان', null],
  [72, 'معدنی', null],
  [813, 'سی پی جی', null],
  [819, 'کاربر ویژه', null],
  [827, 'پامیدکو', null],
  [834, 'کاربر ویژه معدن', null],
  [16, 'پامیدکو - گندله سازی', 1],
  [20, 'راننده استیجاری - گندله سازی', 1],
  [35, 'آپکو - فولاد سازی', 29],
  [36, 'خدمات فنی فولاد یزد - فولاد سازی', 29],
  [39, 'مهر آریان پارس - فولاد سازی', 29],
  [44, 'شرکت تعاونی مجتمع صنعتی چادرملو', 43],
  [51, 'پاکراه تاز طوس', 43],
  [59, 'شرکت تعاونی تلاشگران مجتمع ارفع', 58],
  [60, 'صدرا سازه اردکان', 58],
  [61, 'آذرخش پردیس پترو', 58],
  [63, 'هافکا', 62],
  [64, 'غدیر', 62],
  [65, 'خوان گستر', 62],
  [66, 'میرابوالحسنی', 62],
  [67, 'فرانیرو', 62],
  [68, 'منار سازه', 62],
  [69, 'پایدار', 62],
  [70, 'رضایی', 62],
  [71, 'راننده سرویس', 62],
  [815, 'گندله سازی بهاباد', 62],
  [816, 'تعاونی تالی سازان آتیه بهاباد', 62],
  [820, 'فولاد غدیر', 62],
  [832, 'پامیدکو - غدیر', 62],
  [73, 'صنعت و معدن یزد یوتاب', 72],
  [810, 'طاهر گستران کاسپین', 72],
  [811, 'بهفراز', 72],
  [812, 'آسفالت طوس', 72],
  [821, 'آپادانا', 72],
  [823, 'یزدیوتاب', 72],
  [824, 'شرکت تعاونی مجتمع معدنی', 72],
];

export interface CompanySeedReport {
  raw: number;
  inserted: number;
  existing: string[];
  deleted: string[];
  skipped: Array<{
    name: string;
    reason: 'PARENT_UNAVAILABLE' | 'AMBIGUOUS_NAME' | 'RELATIONSHIP_MISMATCH';
  }>;
}

/** ReadCommitted caller transaction; no update/upsert/restore or numeric database IDs. */
export async function seedCompanyData(
  tx: Prisma.TransactionClient,
  inputs: readonly CompanySeedInput[] = COMPANY_SEED_DATA,
): Promise<CompanySeedReport> {
  await tx.$queryRaw`SELECT set_config('TimeZone', 'UTC', true)`;
  await lockCompanies(tx);
  const report: CompanySeedReport = {
    raw: inputs.length,
    inserted: 0,
    existing: [],
    deleted: [],
    skipped: [],
  };
  const ids = new Map<number, string>();
  const ordered = [
    ...inputs.filter(([, , parent]) => parent === null),
    ...inputs.filter(([, , parent]) => parent !== null),
  ];
  for (const [legacyId, name, legacyParentId] of ordered) {
    const parentId = legacyParentId === null ? null : ids.get(legacyParentId);
    if (parentId === undefined) {
      report.skipped.push({ name, reason: 'PARENT_UNAVAILABLE' });
      continue;
    }
    const type = legacyParentId === null ? CompanyType.TYPE_1 : CompanyType.TYPE_2;
    // Include reserved deleted rows. Normalization is the established database
    // whitespace/case policy; creation preserves the supplied name verbatim.
    const candidates = await tx.$queryRaw<
      Array<{ id: string; type: CompanyType; parentId: string | null; deletedAt: Date | null }>
    >`
      SELECT id, type, parent_id AS "parentId", deleted_at AS "deletedAt" FROM companies
      WHERE reference_normalized_name(name) = reference_normalized_name(${name})
      ORDER BY id
    `;
    if (candidates.length > 1) {
      report.skipped.push({ name, reason: 'AMBIGUOUS_NAME' });
      continue;
    }
    const existing = candidates[0];
    if (existing) {
      if (existing.type !== type || existing.parentId !== parentId) {
        report.skipped.push({ name, reason: 'RELATIONSHIP_MISMATCH' });
        continue;
      }
      if (existing.deletedAt) report.deleted.push(name);
      else {
        report.existing.push(name);
        ids.set(legacyId, existing.id);
      }
      continue;
    }
    // Format-valid generated fixture numbers, not a claim of assigned/routable mobiles.
    // Only generated on insertion; a rerun never changes any existing field or link.
    const phone = `09${String(randomInt(0, 1_000_000_000)).padStart(9, '0')}`;
    const created = await tx.company.create({
      data: { name, type, parentId, phone, status: true },
      select: { id: true },
    });
    ids.set(legacyId, created.id);
    report.inserted += 1;
  }
  return report;
}
