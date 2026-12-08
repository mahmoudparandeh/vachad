import { Service } from '@angular/core';
import { OriginalReferenceAdapter } from './original-reference-adapter';

@Service()
export class CityService extends OriginalReferenceAdapter {
  protected readonly kind = 'cities';
}
