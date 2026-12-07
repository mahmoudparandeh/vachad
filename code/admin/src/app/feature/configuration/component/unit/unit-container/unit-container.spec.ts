import { ComponentFixture, TestBed } from '@angular/core/testing';
import { UnitContainer } from './unit-container';

describe('UnitContainer', () => {
  let component: UnitContainer;
  let fixture: ComponentFixture<UnitContainer>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [UnitContainer],
    }).compileComponents();

    fixture = TestBed.createComponent(UnitContainer);
    component = fixture.componentInstance;
    await fixture.whenStable();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
