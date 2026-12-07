import { ComponentFixture, TestBed } from '@angular/core/testing';
import { UnitActionBar } from './unit-action-bar';

describe('UnitActionBar', () => {
  let component: UnitActionBar;
  let fixture: ComponentFixture<UnitActionBar>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [UnitActionBar],
    }).compileComponents();

    fixture = TestBed.createComponent(UnitActionBar);
    component = fixture.componentInstance;
    await fixture.whenStable();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
