import { ComponentFixture, TestBed } from '@angular/core/testing';

import { ConfirmComponent } from './confirm.component';
import { NZ_MODAL_DATA, NzModalRef } from 'ng-zorro-antd/modal';

describe('ConfirmComponent', () => {
  let component: ConfirmComponent;
  let fixture: ComponentFixture<ConfirmComponent>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [ConfirmComponent],
      providers: [
        { provide: NZ_MODAL_DATA, useValue: { title: 'حذف آزمایشی', text: 'تأیید حذف', id: 1 } },
        { provide: NzModalRef, useValue: { close: vi.fn() } },
      ],
    })
    .compileComponents();

    fixture = TestBed.createComponent(ConfirmComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
