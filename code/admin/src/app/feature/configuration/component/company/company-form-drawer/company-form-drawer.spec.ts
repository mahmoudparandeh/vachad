import { ComponentFixture, TestBed } from '@angular/core/testing';
import { CompanyFormDrawer } from './company-form-drawer';

describe('CompanyFormDrawer', () => {
  let component: CompanyFormDrawer;
  let fixture: ComponentFixture<CompanyFormDrawer>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [CompanyFormDrawer],
    }).compileComponents();

    fixture = TestBed.createComponent(CompanyFormDrawer);
    component = fixture.componentInstance;
    await fixture.whenStable();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
