import { referenceRow } from '../../../test/fixtures/reference.factory';
import { explicitBoolean, normalizeReferenceName, referenceForest } from './reference.utils';

describe('Reference data transformations', () => {
  it.each(['  Test\t Name\n', '\u00a0Test\u2003Name\ufeff', 'Test Name'])(
    'normalizes whitespace in %p',
    (name) => {
      expect(normalizeReferenceName(name)).toBe('Test Name');
    },
  );

  it.each([
    ['true', true],
    ['false', false],
    [true, true],
    [false, false],
    ['0', '0'],
    [null, null],
  ])('parses only an explicit boolean value %p', (input, expected) => {
    expect(explicitBoolean(input)).toBe(expected);
  });

  it('links arbitrary levels even when children precede parents in the sorted result', () => {
    const root = referenceRow();
    const child = referenceRow({ parentId: root.id });
    const grandchild = referenceRow({ parentId: child.id });
    expect(referenceForest([grandchild, child, root])).toEqual([
      { ...root, children: [{ ...child, children: [{ ...grandchild, children: [] }] }] },
    ]);
  });

  it('promotes children of absent parents without importing any excluded records', () => {
    const root = referenceRow();
    const child = referenceRow({ parentId: root.id });
    expect(referenceForest([child])).toEqual([{ ...child, children: [] }]);
  });

  it('returns an empty forest for an empty match', () => {
    expect(referenceForest([])).toEqual([]);
  });
});
