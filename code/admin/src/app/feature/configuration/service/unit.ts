import { Service } from '@angular/core';
import { OriginalReferenceAdapter } from './original-reference-adapter';

@Service()
export class UnitService extends OriginalReferenceAdapter {
  protected readonly kind = 'units';
}
