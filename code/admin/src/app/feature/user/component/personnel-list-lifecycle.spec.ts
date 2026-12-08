import { ErrorHandler, signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { NzImageService } from 'ng-zorro-antd/image';
import { NzMessageService } from 'ng-zorro-antd/message';
import { Subject } from 'rxjs';
import { SessionService } from '../../../core/service/session.service';
import { ConfigStore } from '../../../core/store/config.store';
import { BearerPipe } from '../../../pattern/file-preview/bearer.pipe';
import { PersonnelService } from '../service/personnel';
import { RelatedPersonnelService } from '../service/related-personnel';
import { PersonnelStore } from '../store/personnel.store';
import { RelatedPersonnelStore } from '../store/related-personnel.store';
import { PersonnelList } from './personnel/personnel-list/personnel-list';

describe('PersonnelList request lifecycle', () => {
  it('submits the latest search query while a previous request is loading', () => {
    const loading = signal(true);
    const loadList = vi.fn();
    const empty = signal([]);
    const meta = signal(undefined);
    const error = signal<string | null>(null);
    TestBed.configureTestingModule({ providers: [
      { provide: PersonnelService, useValue: {} },
      { provide: RelatedPersonnelService, useValue: {} },
      { provide: PersonnelStore, useValue: { loadList, selectListData: () => empty, selectListMeta: () => meta, selectListError: () => error, isListLoading: () => loading } },
      { provide: RelatedPersonnelStore, useValue: { loadAll: vi.fn(), selectList: () => signal(null), selectListError: () => error, isListLoading: () => signal(false) } },
      { provide: SessionService, useValue: { hasPermission: () => true, requestsCancelled$: new Subject<void>() } },
      { provide: ConfigStore, useValue: {} },
      { provide: ErrorHandler, useValue: { handleError: vi.fn() } },
      { provide: NzMessageService, useValue: { success: vi.fn() } },
      { provide: NzImageService, useValue: { preview: vi.fn() } },
      { provide: BearerPipe, useValue: { transform: vi.fn() } },
    ] });
    TestBed.overrideComponent(PersonnelList, { set: { template: '', imports: [] } });

    const component = TestBed.createComponent(PersonnelList).componentInstance;
    component.request = { ...component.request, search: 'جدیدترین جستجو' };
    component.getData();

    expect(loadList).toHaveBeenCalledExactlyOnceWith({ storeId: component.storeId, params: component.request });
  });
});
