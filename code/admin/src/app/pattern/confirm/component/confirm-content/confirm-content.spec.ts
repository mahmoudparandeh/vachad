import { ComponentFixture, TestBed } from '@angular/core/testing';
import { ConfirmContent } from './confirm-content';
import { NZ_MODAL_DATA } from 'ng-zorro-antd/modal';

describe('ConfirmContent', () => {
  let component: ConfirmContent;
  let fixture: ComponentFixture<ConfirmContent>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [ConfirmContent],
      providers: [{ provide: NZ_MODAL_DATA, useValue: { config: { title: 'حذف آزمایشی', confirmText: 'حذف', cancelText: 'انصراف', variant: 'danger' }, close: vi.fn() } }],
    }).compileComponents();

    fixture = TestBed.createComponent(ConfirmContent);
    component = fixture.componentInstance;
    await fixture.whenStable();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
