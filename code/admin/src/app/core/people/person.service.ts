import { inject, Service } from '@angular/core';
import { map } from 'rxjs';
import { ApiClient } from '../api/api-client';

@Service()
export class PersonService {
  private readonly api = inject(ApiClient);
  lookup(nationalCode: string) {
    return this.api.request('POST /persons/lookup', { body: { nationalCode } }).pipe(map(response => response.data));
  }
}
