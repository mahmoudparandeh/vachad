import { plainToInstance } from 'class-transformer';
import { validateSync } from 'class-validator';
import { CreateCompanyDto, UpdateCompanyDto } from './company-write.dto';
import { companyInput, companyRow } from '../../../../test/fixtures/company.factory';

describe('Conditional company DTO validation', () => {
  it.each(['TYPE_2', 'TYPE_3', 'TYPE_4'] as const)(
    'requires a parent for %s on creation',
    (type) => {
      expect(validateSync(plainToInstance(CreateCompanyDto, companyInput({ type })))).not.toEqual(
        [],
      );
      expect(
        validateSync(plainToInstance(CreateCompanyDto, companyInput({ type, parentId: null }))),
      ).not.toEqual([]);
      expect(
        validateSync(
          plainToInstance(CreateCompanyDto, companyInput({ type, parentId: companyRow().id })),
        ),
      ).toEqual([]);
    },
  );
  it('allows omitted or null root parent and rejects a nonnull root parent', () => {
    expect(validateSync(plainToInstance(CreateCompanyDto, companyInput()))).toEqual([]);
    expect(
      validateSync(plainToInstance(CreateCompanyDto, companyInput({ parentId: null }))),
    ).toEqual([]);
    expect(
      validateSync(plainToInstance(CreateCompanyDto, companyInput({ parentId: companyRow().id }))),
    ).not.toEqual([]);
  });
  it('allows omitted patch state for effective-state service validation', () => {
    expect(validateSync(plainToInstance(UpdateCompanyDto, {}))).toEqual([]);
    expect(validateSync(plainToInstance(UpdateCompanyDto, { type: 'TYPE_1' }))).toEqual([]);
    expect(validateSync(plainToInstance(UpdateCompanyDto, { parentId: null }))).toEqual([]);
  });
  it('rejects null representatives and accepts an explicit empty replacement', () => {
    expect(validateSync(plainToInstance(UpdateCompanyDto, { representatives: null }))).not.toEqual(
      [],
    );
    expect(validateSync(plainToInstance(UpdateCompanyDto, { representatives: [] }))).toEqual([]);
  });
});
