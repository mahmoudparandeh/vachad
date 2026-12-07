import { ComponentFixture, TestBed } from '@angular/core/testing';
import { CompanyInfoDrawer } from './company-info-drawer';

describe('CompanyInfoDrawer', () => {
  let component: CompanyInfoDrawer;
  let fixture: ComponentFixture<CompanyInfoDrawer>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [CompanyInfoDrawer],
    }).compileComponents();

    fixture = TestBed.createComponent(CompanyInfoDrawer);
    component = fixture.componentInstance;
    await fixture.whenStable();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
