import { ComponentFixture, TestBed } from '@angular/core/testing';

import { ModalHeaderComponent } from './modal-header.component';
import { NzModalRef } from 'ng-zorro-antd/modal';

describe('ModalHeaderComponent', () => {
  let component: ModalHeaderComponent;
  let fixture: ComponentFixture<ModalHeaderComponent>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [ModalHeaderComponent],
      providers: [{ provide: NzModalRef, useValue: { close: vi.fn() } }],
    })
    .compileComponents();

    fixture = TestBed.createComponent(ModalHeaderComponent);
    fixture.componentRef.setInput('title', 'عنوان آزمایشی');
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
