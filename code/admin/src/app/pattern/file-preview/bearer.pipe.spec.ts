import { BearerPipe } from './bearer.pipe';
import { TestBed } from '@angular/core/testing';

describe('BearerPipe', () => {
  it('create an instance', () => {
    const pipe = TestBed.runInInjectionContext(() => new BearerPipe());
    expect(pipe).toBeTruthy();
  });
});
