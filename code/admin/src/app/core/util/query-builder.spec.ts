import { HttpParams } from '@angular/common/http';
import { QueryBuilder } from './query-builder'; // adjust the path accordingly

describe('QueryBuilder', () => {
  let queryBuilder: QueryBuilder;

  beforeEach(() => {
    queryBuilder = new QueryBuilder();
  });

  it('should add a parameter', () => {
    queryBuilder.add('key1', 'value1');
    expect(queryBuilder.has('key1')).toBe(true);
    expect(queryBuilder.get('key1')).toBe('value1');
  });

  it('should remove a parameter', () => {
    queryBuilder.add('key1', 'value1');
    queryBuilder.remove('key1');
    expect(queryBuilder.has('key1')).toBe(false);
  });

  it('should check if a parameter exists', () => {
    queryBuilder.add('key1', 'value1');
    expect(queryBuilder.has('key1')).toBe(true);
    expect(queryBuilder.has('key2')).toBe(false);
  });

  it('should get the value of a parameter', () => {
    queryBuilder.add('key1', 'value1');
    expect(queryBuilder.get('key1')).toBe('value1');
    expect(queryBuilder.get('key2')).toBeUndefined();
  });

  it('should clear all parameters', () => {
    queryBuilder.add('key1', 'value1');
    queryBuilder.add('key2', 'value2');
    queryBuilder.clear();
    expect(queryBuilder.has('key1')).toBe(false);
    expect(queryBuilder.has('key2')).toBe(false);
  });

  it('should build HttpParams correctly', () => {
    queryBuilder.add('key1', 'value1');
    queryBuilder.add('key2', 42);
    queryBuilder.add('key3', true);
    queryBuilder.add('key4', ['val1', 'val2']);

    const params: HttpParams = queryBuilder.build();

    expect(params.get('key1')).toBe('value1');
    expect(params.get('key2')).toBe('42');
    expect(params.get('key3')).toBe('true');
    expect(params.getAll('key4')).toEqual(['val1', 'val2']);
  });
});
