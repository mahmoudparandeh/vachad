import { ComponentFixture, TestBed } from '@angular/core/testing';
import { CompanyCard } from './company-card';

describe('CompanyCard', () => {
  let component: CompanyCard;
  let fixture: ComponentFixture<CompanyCard>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [CompanyCard],
    }).compileComponents();

    fixture = TestBed.createComponent(CompanyCard);
    fixture.componentRef.setInput('company', { id: 1, name: 'شرکت آزمایشی', phoneNumber: '02100000000', status: 1, parentId: null, parent: null, type: 1, members: [], createdAt: '2026-12-07', updatedAt: null });
    component = fixture.componentInstance;
    await fixture.whenStable();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
