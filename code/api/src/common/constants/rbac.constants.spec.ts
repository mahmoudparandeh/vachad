import { ALL_PERMISSION_SLUGS, PERMISSION_DEFINITIONS } from './rbac.constants';

describe('Canonical permission catalog', () => {
  it('defines every stable permission slug exactly once', () => {
    const definitionSlugs = PERMISSION_DEFINITIONS.map(({ slug }) => slug);

    expect(definitionSlugs).toHaveLength(47);
    expect(new Set(definitionSlugs).size).toBe(definitionSlugs.length);
    expect([...definitionSlugs].sort()).toEqual([...ALL_PERMISSION_SLUGS].sort());
  });

  it.each(PERMISSION_DEFINITIONS)(
    'keeps the display name and description of $slug entirely in Persian',
    ({ name, description }) => {
      expect(name).toMatch(/^[\p{Script=Arabic}\p{Mark}\s\u200c،؛-]+$/u);
      expect(description).toMatch(/^[\p{Script=Arabic}\p{Mark}\s\u200c،؛-]+$/u);
      expect(name).toMatch(
        /^(ارسال|ایجاد|مشاهده|خواندن|ویرایش|حذف|بازیابی|تغییر وضعیت|تخصیص|بارگذاری)\s\S/u,
      );
    },
  );
});
