import { ComponentFixture, TestBed } from '@angular/core/testing';
import { UnitInfoDrawer } from './unit-info-drawer';

describe('UnitInfoDrawer', () => {
  let component: UnitInfoDrawer;
  let fixture: ComponentFixture<UnitInfoDrawer>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [UnitInfoDrawer],
    }).compileComponents();

    fixture = TestBed.createComponent(UnitInfoDrawer);
    component = fixture.componentInstance;
    await fixture.whenStable();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
