import { ComponentFixture, TestBed } from '@angular/core/testing';
import { CompanyActionBar } from './company-action-bar';

describe('CompanyActionBar', () => {
  let component: CompanyActionBar;
  let fixture: ComponentFixture<CompanyActionBar>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [CompanyActionBar],
    }).compileComponents();

    fixture = TestBed.createComponent(CompanyActionBar);
    component = fixture.componentInstance;
    await fixture.whenStable();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
