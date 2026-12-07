import { ComponentFixture, TestBed } from '@angular/core/testing';
import { UnitFormDrawer } from './unit-form-drawer';

describe('UnitFormDrawer', () => {
  let component: UnitFormDrawer;
  let fixture: ComponentFixture<UnitFormDrawer>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [UnitFormDrawer],
    }).compileComponents();

    fixture = TestBed.createComponent(UnitFormDrawer);
    component = fixture.componentInstance;
    await fixture.whenStable();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
