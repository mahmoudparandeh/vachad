import { Service } from '@angular/core';
import { OriginalReferenceAdapter } from './original-reference-adapter';

@Service()
export class FieldService extends OriginalReferenceAdapter {
  protected readonly kind = 'fields';
}
