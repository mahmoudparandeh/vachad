import { ComponentFixture, TestBed } from '@angular/core/testing';
import { CompanyContainer } from './company-container';

describe('CompanyContainer', () => {
  let component: CompanyContainer;
  let fixture: ComponentFixture<CompanyContainer>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [CompanyContainer],
    }).compileComponents();

    fixture = TestBed.createComponent(CompanyContainer);
    component = fixture.componentInstance;
    await fixture.whenStable();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
