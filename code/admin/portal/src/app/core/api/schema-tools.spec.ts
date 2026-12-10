import { contracts } from './contract.gen';
import { cleanQuery, validateSchema } from './schema-tools';
describe('API filters', () => {
  it('keeps false status filters', () => {
    expect(cleanQuery({ status: false }, contracts.getApiV1AdminCities.query)).toEqual({
      status: false,
    });
  });
  it('converts numeric query input and strips unknown fields', () => {
    expect(
      cleanQuery({ page: '2', limit: '30', unsupported: 'x' }, contracts.getApiV1AdminUsers.query),
    ).toEqual({ page: 2, limit: 30 });
  });
  it('does not send page or limit to all endpoints', () => {
    expect(
      cleanQuery({ page: 2, limit: 100, search: 'test' }, contracts.getApiV1AdminCitiesAll.query),
    ).toEqual({ search: 'test' });
  });
  it('retains the literal null root filter', () => {
    expect(cleanQuery({ parentId: 'null' }, contracts.getApiV1AdminCities.query)).toEqual({
      parentId: 'null',
    });
  });
  it('rejects an unsupported sort option', () => {
    expect(cleanQuery({ sortBy: 'password' }, contracts.getApiV1AdminUsers.query)).toEqual({});
  });
  it('validates required unified identity fields', () => {
    expect(
      validateSchema(
        {
          person: { firstName: 'علی', lastName: 'رضایی' },
          personnel: { companyId: '01900000-0000-4000-8000-000000000001', personnelCode: 'A-1' },
        },
        contracts.postApiV1AdminPersonnel.body ?? {},
      ),
    ).toHaveProperty('person.nationalCode');
  });
  it('rejects unexpected unified request properties', () => {
    expect(
      validateSchema({ name: 'تهران', secret: 'unexpected' }, contracts.postApiV1AdminCities.body ?? {}),
    ).toHaveProperty('secret');
  });
});
