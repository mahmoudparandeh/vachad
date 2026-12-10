import { TestBed } from '@angular/core/testing';
import { vi } from 'vitest';
import { EntityApi } from './entity-api';
import { EntityStore } from './entity-store';
import { buildEntityPage } from '../testing/factories';
import { Diagnostics } from '../diagnostics/diagnostics';
import { AppError } from '../api/app-error';
describe('Feature list store', () => {
  it('loads records and server pagination', async () => {
    const result = buildEntityPage();
    TestBed.configureTestingModule({
      providers: [
        EntityStore,
        { provide: EntityApi, useValue: { list: vi.fn().mockResolvedValue(result) } },
      ],
    });
    const store = TestBed.inject(EntityStore);
    store.load({});
    await vi.waitFor(() => expect(store.loading()).toBe(false));
    expect(store.entities()[0]?.id).toBe(result.rows[0].id);
    expect(store.meta().total).toBe(1);
  });
  it('exposes an actionable error after a failed request', async () => {
    TestBed.configureTestingModule({
      providers: [
        EntityStore,
        {
          provide: EntityApi,
          useValue: {
            list: vi
              .fn()
              .mockRejectedValue(new AppError('UNAVAILABLE', 503, 'سرویس در دسترس نیست.')),
          },
        },
        { provide: Diagnostics, useValue: { handleError: vi.fn() } },
      ],
    });
    const store = TestBed.inject(EntityStore);
    store.load({});
    await vi.waitFor(() => expect(store.error()).toContain('سرویس'));
    expect(store.entities()).toEqual([]);
  });
});
