import { BadRequestException } from '@nestjs/common';
import { createValidationPipe } from '@common/pipes/validation-pipe.factory';
import { CreateCompanionDto, UpdateCompanionDto } from './companion-write.dto';
import { CompanionAllQueryDto } from './companion-query.dto';
import { companionRow } from '../../../../test/fixtures/companion.factory';
import { ROLE_DEFINITIONS } from '@common/constants/rbac.constants';

const pipe = createValidationPipe();
describe('Companion validation and authorization defaults', () => {
  it.each(['parentId', 'personId', 'relationship'])(
    'rejects explicit null PATCH %s',
    async (field) => {
      await expect(
        pipe.transform({ [field]: null }, { type: 'body', metatype: UpdateCompanionDto }),
      ).rejects.toBeInstanceOf(BadRequestException);
    },
  );
  it.each(['firstName', 'lastName', 'nationalCode', 'phone', 'fatherName', 'birthDate', 'gender'])(
    'rejects identity field %s',
    async (field) => {
      await expect(
        pipe.transform({ [field]: 'forbidden' }, { type: 'body', metatype: UpdateCompanionDto }),
      ).rejects.toBeInstanceOf(BadRequestException);
    },
  );
  it('requires a parent on all and accepts null city without adding a uniqueness restriction', async () => {
    const row = companionRow();
    await expect(
      pipe.transform({}, { type: 'query', metatype: CompanionAllQueryDto }),
    ).rejects.toBeInstanceOf(BadRequestException);
    expect(
      await pipe.transform(
        {
          parentId: row.parentId,
          personId: row.personId,
          relationship: row.relationship,
          cityId: null,
        },
        { type: 'body', metatype: CreateCompanionDto },
      ),
    ).toMatchObject({ cityId: null });
  });
  it.each(['admin', 'user'])('does not grant companion permissions to default %s', (slug) => {
    expect(
      ROLE_DEFINITIONS.find((role) => role.slug === slug)?.permissionSlugs.some((permission) =>
        permission.startsWith('personnel-companions.'),
      ),
    ).toBe(false);
  });
});
