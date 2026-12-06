import { BadRequestException } from '@nestjs/common';
import {
  CreatePersonnelDto,
  CreateUnifiedPersonnelDto,
} from '@modules/personnel/dto/personnel-write.dto';
import {
  CreateCompanionDto,
  CreateUnifiedCompanionDto,
} from '@modules/personnel-companions/dto/companion-write.dto';
import { CreateUserDto } from '@modules/users/dto/create-user.dto';
import { CreateUnifiedUserDto } from '@modules/users/dto/unified-user.dto';
import { personnelRow } from '../../../test/fixtures/personnel.factory';
import { personInput } from '../../../test/fixtures/identity.factory';
import { validatedPersonBody } from './validated-person-body.pipe';

const cases = [
  { nested: CreateUnifiedPersonnelDto, legacy: CreatePersonnelDto, key: 'personnel' },
  { nested: CreateUnifiedCompanionDto, legacy: CreateCompanionDto, key: 'companion' },
  { nested: CreateUnifiedUserDto, legacy: CreateUserDto, key: 'user' },
];
describe.each(cases)('Strict $key public DTO alternatives', ({ nested, legacy, key }) => {
  const pipe = validatedPersonBody(nested, legacy, key);
  it('validates nested fields rather than treating the union as an unchecked object', async () => {
    await expect(
      pipe.transform(
        { person: { ...personInput(), password: 'forbidden' }, [key]: {} },
        { type: 'body' },
      ),
    ).rejects.toBeInstanceOf(BadRequestException);
  });
  it('rejects a mixed nested and legacy selection shape', async () => {
    const row = personnelRow();
    await expect(
      pipe.transform(
        {
          person: personInput(),
          [key]: {},
          personId: row.personId,
          firstName: row.person.firstName,
        },
        { type: 'body' },
      ),
    ).rejects.toBeInstanceOf(BadRequestException);
  });
  it.each([null, [], 'invalid'])('rejects non-object input %s', async (input: unknown) => {
    await expect(pipe.transform(input, { type: 'body' })).rejects.toBeInstanceOf(
      BadRequestException,
    );
  });
});
