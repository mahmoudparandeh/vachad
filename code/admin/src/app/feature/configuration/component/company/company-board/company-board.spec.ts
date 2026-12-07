import { ComponentFixture, TestBed } from '@angular/core/testing';
import { CompanyBoard } from './company-board';

describe('CompanyBoard', () => {
  let component: CompanyBoard;
  let fixture: ComponentFixture<CompanyBoard>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [CompanyBoard],
    }).compileComponents();

    fixture = TestBed.createComponent(CompanyBoard);
    fixture.componentRef.setInput('columns', []);
    component = fixture.componentInstance;
    await fixture.whenStable();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
