import { formBody, formValues } from './editor-schema';
describe('Changed-field editing', () => {
  it('preserves omitted company representatives during edits', () => {
    const original = formValues('patchApiV1AdminCompaniesId', {
      name: 'نمونه',
      type: 'TYPE_1',
      status: true,
      representatives: [],
    });
    expect(formBody('patchApiV1AdminCompaniesId', { ...original, name: 'نام تازه' }, original)).toEqual({
      name: 'نام تازه',
    });
  });
  it('sends an explicit empty representative list when cleared', () => {
    const original = formValues('patchApiV1AdminCompaniesId', {
      name: 'نمونه',
      representatives: [{ id: '01900000-0000-4000-8000-000000000002' }],
    });
    expect(
      formBody('patchApiV1AdminCompaniesId', { ...original, representatives: [] }, original),
    ).toEqual({ representatives: [] });
  });
  it('uses JSON booleans for reference status', () => {
    expect(formBody('postApiV1AdminCities', { name: 'تهران', status: 'false' })).toEqual({
      name: 'تهران',
      status: false,
    });
  });
  it('clears a nullable parent explicitly on edit', () => {
    const original = formValues('patchApiV1AdminCitiesId', {
      name: 'تهران',
      parentId: '01900000-0000-4000-8000-000000000002',
    });
    expect(formBody('patchApiV1AdminCitiesId', { ...original, parentId: '' }, original)).toEqual({
      parentId: null,
    });
  });
  it('accepts the null clear value emitted by NG-ZORRO without sending null for a non-nullable status', () => {
    expect(formBody('postApiV1AdminCities', { name: 'تهران', status: null })).toEqual({ name: 'تهران' });
  });
});
