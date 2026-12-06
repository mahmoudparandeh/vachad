import { createValidationPipe } from '@common/pipes/validation-pipe.factory';
import { BadRequestException } from '@nestjs/common';
import { CreatePersonnelDto, UpdatePersonnelDto } from './personnel-write.dto';
import { personnelRow } from '../../../../test/fixtures/personnel.factory';

const pipe = createValidationPipe();
describe('Personnel write validation', () => {
  it.each(['status', 'organizationalStatus', 'companyId', 'personnelCode'])(
    'rejects null for the nonnullable PATCH field %s',
    async (field) => {
      await expect(
        pipe.transform({ [field]: null }, { type: 'body', metatype: UpdatePersonnelDto }),
      ).rejects.toBeInstanceOf(BadRequestException);
    },
  );
  it.each(['personId', 'firstName', 'lastName', 'nationalCode', 'phone'])(
    'rejects identity reassignment or mutation through %s',
    async (field) => {
      await expect(
        pipe.transform({ [field]: 'forbidden' }, { type: 'body', metatype: UpdatePersonnelDto }),
      ).rejects.toBeInstanceOf(BadRequestException);
    },
  );
  it('accepts explicit null optional references and independent valid statuses', async () => {
    expect(
      await pipe.transform(
        {
          cityId: null,
          unitId: null,
          positionId: null,
          fieldId: null,
          status: 'APPROVED',
          organizationalStatus: 'REJECTED',
        },
        { type: 'body', metatype: UpdatePersonnelDto },
      ),
    ).toMatchObject({ cityId: null, status: 'APPROVED', organizationalStatus: 'REJECTED' });
  });
  it('trims codes before enforcing the stored length', async () => {
    const row = personnelRow();
    expect(
      await pipe.transform(
        { personId: row.personId, companyId: row.companyId, personnelCode: ` ${'x'.repeat(50)} ` },
        { type: 'body', metatype: CreatePersonnelDto },
      ),
    ).toMatchObject({ personnelCode: 'x'.repeat(50) });
  });
});
