import { ErrorHandler, signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { NzMessageService } from 'ng-zorro-antd/message';
import { NzModalService } from 'ng-zorro-antd/modal';
import { of, Subject } from 'rxjs';
import { SessionService } from '../../../../../core/service/session.service';
import { CompanyView } from '../../../model/company.model';
import { CompanyStatus } from '../../../model/company.enum';
import { CompanyService } from '../../../service/company';
import { CompanyStore } from '../../../store/company.store';
import { ConfirmService } from '../../../../../pattern/confirm/service/confirm';
import { CompanyContainer } from './company-container';

function buildCompanyView(): CompanyView {
  return {
    id: '01900000-0000-4000-8000-000000000101', name: 'شرکت آزمایشی', createdAt: '', updatedAt: null,
    phoneNumber: '', status: CompanyStatus.Active, parentId: null, parent: null, type: 1, members: [],
  };
}

describe('CompanyContainer deletion lifecycle', () => {
  it('releases the delete lock on session cancellation and tears down on destroy', () => {
    const firstRequest = new Subject<void>();
    const secondRequest = new Subject<void>();
    const deleteCompany = vi.fn().mockReturnValueOnce(firstRequest).mockReturnValueOnce(secondRequest);
    const cancelled = new Subject<void>();
    const contextChanged = new Subject<void>();
    const companyData = signal<CompanyView[] | undefined>([]);
    TestBed.configureTestingModule({ providers: [
      { provide: CompanyService, useValue: { delete: deleteCompany } },
      { provide: CompanyStore, useValue: {
        isListLoading: () => signal(false), selectListError: () => signal(null), selectCatalogData: () => signal(null),
        selectListData: () => companyData, loadList: vi.fn(), removeCatalogItem: vi.fn(),
      } },
      { provide: ConfirmService, useValue: { confirm: () => of(true) } },
      { provide: SessionService, useValue: { hasPermission: () => true, requestsCancelled$: cancelled, contextChanged$: contextChanged } },
      { provide: NzMessageService, useValue: { success: vi.fn(), info: vi.fn() } },
      { provide: NzModalService, useValue: {} },
      { provide: ErrorHandler, useValue: { handleError: vi.fn() } },
    ] });
    TestBed.overrideComponent(CompanyContainer, { set: { template: '', imports: [] } });
    const fixture = TestBed.createComponent(CompanyContainer);
    const event = { action: 'delete', company: buildCompanyView() } as const;

    fixture.componentInstance.onCompanyAction(event);
    expect(firstRequest.observed).toBe(true);
    cancelled.next();
    expect(firstRequest.observed).toBe(false);

    fixture.componentInstance.onCompanyAction(event);
    expect(deleteCompany).toHaveBeenCalledTimes(2);
    fixture.destroy();
    expect(secondRequest.observed).toBe(false);
  });
});
