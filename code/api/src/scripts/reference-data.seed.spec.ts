import { REFERENCE_SEED_NAMES } from './reference-data.seed';
import { expectedReferenceSeedInputs } from '../../test/fixtures/reference-seed.factory';

describe('Reference seed dataset', () => {
  it('retains all 71 supplied inputs exactly, including spelling, punctuation and whitespace', () => {
    expect(REFERENCE_SEED_NAMES).toEqual(expectedReferenceSeedInputs);
  });
});
