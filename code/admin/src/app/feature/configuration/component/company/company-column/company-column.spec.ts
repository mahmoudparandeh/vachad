import { ComponentFixture, TestBed } from '@angular/core/testing';
import { CompanyColumn } from './company-column';

describe('CompanyColumn', () => {
  let component: CompanyColumn;
  let fixture: ComponentFixture<CompanyColumn>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [CompanyColumn],
    }).compileComponents();

    fixture = TestBed.createComponent(CompanyColumn);
    fixture.componentRef.setInput('column', { id: 1, title: 'شرکت‌ها', companies: [] });
    component = fixture.componentInstance;
    await fixture.whenStable();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
