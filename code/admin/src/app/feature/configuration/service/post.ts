import { Service } from '@angular/core';
import { OriginalReferenceAdapter } from './original-reference-adapter';

@Service()
export class PostService extends OriginalReferenceAdapter {
  protected readonly kind = 'positions';
}
