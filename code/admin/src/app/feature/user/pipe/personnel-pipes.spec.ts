import type { ApiOperations } from '../../../core/api/generated-contracts';
import { OrgStatusColorPipe, OrgStatusPipe, PersonnelStatusColorPipe, PersonnelStatusPipe } from './personnel-pipes';

type ReviewStatus = NonNullable<ApiOperations['GET /personnel']['query']['status']>;

describe('personnel status presentation', () => {
  it.each([
    ['UNDER_REVIEW', 'در انتظار بررسی', 'text-warning'],
    ['APPROVED', 'تایید شده', 'text-success'],
    ['REJECTED', 'رد شده', 'text-danger'],
  ] as const)(
    'presents the backend review status %s consistently',
    (status: ReviewStatus, label, color) => {
      expect(new PersonnelStatusPipe().transform(status)).toBe(label);
      expect(new PersonnelStatusColorPipe().transform(status)).toBe(color);
      expect(new OrgStatusPipe().transform(status)).toBe(label);
      expect(new OrgStatusColorPipe().transform(status)).toBe(color);
    },
  );
});
