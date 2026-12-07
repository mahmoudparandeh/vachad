import { TestBed } from '@angular/core/testing';
import { CounterStore, CounterStoreType } from './counter.store';

describe('CounterStore', () => {
  let store: CounterStoreType;

  beforeEach(() => {
    TestBed.configureTestingModule({});
    store = TestBed.inject(CounterStore);
  });

  it('should be created', () => {
    expect(store).toBeTruthy();
  });

  it('should have initial count of 0', () => {
    expect(store.count()).toBe(0);
  });

  it('should increment count', () => {
    store.increment();
    expect(store.count()).toBe(1);
  });

  it('should decrement count', () => {
    store.increment();
    store.decrement();
    expect(store.count()).toBe(0);
  });

  it('should not go below zero when decrementing', () => {
    store.decrement();
    expect(store.count()).toBe(0);
  });

  it('should reset count to zero', () => {
    store.increment();
    store.increment();
    store.reset();
    expect(store.count()).toBe(0);
  });

  it('should compute isEven correctly for odd number', () => {
    store.increment();
    expect(store.isEven()).toBe(false);
  });

  it('should compute isEven correctly for even number', () => {
    store.increment();
    store.increment();
    expect(store.isEven()).toBe(true);
  });

  it('should provide count text', () => {
    store.increment();
    expect(store.countText()).toBe('مقدار شمارنده: 1');
  });
});
