import { HttpParams } from '@angular/common/http';

type QueryParamArray = string | number | boolean;

export class QueryBuilder {
  private readonly params: Map<string, string | number | boolean | QueryParamArray[]>;

  constructor() {
    this.params = new Map();
  }

  add(key: string, value: string | number | boolean | QueryParamArray[]): this {
    this.params.set(key, value);
    return this;
  }

  addFromObject(queryParams: any): this {
    Object.keys(queryParams).forEach(key => {
      this.add(key, queryParams[key]);
    });
    return this;
  }

  remove(key: string): this {
    this.params.delete(key);
    return this;
  }

  has(key: string): boolean {
    return this.params.has(key);
  }

  get(key: string): string | number | boolean | QueryParamArray[] | undefined {
    return this.params.get(key);
  }

  clear(): void {
    this.params.clear();
  }

  build(): HttpParams {
    let queryParams = new HttpParams();
    this.params.forEach((value, key) => {
      if (Array.isArray(value)) {
        value.forEach(item => (queryParams = queryParams.append(key, item)));
      } else if (value !== undefined && value !== null) {
        queryParams = queryParams.set(key, value);
      }
    });
    return queryParams;
  }
}
