import { ComponentFixture, TestBed } from '@angular/core/testing';
import { CityInfoDrawer } from './city-info-drawer';

describe('CityInfoDrawer', () => {
  let component: CityInfoDrawer;
  let fixture: ComponentFixture<CityInfoDrawer>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [CityInfoDrawer],
    }).compileComponents();

    fixture = TestBed.createComponent(CityInfoDrawer);
    component = fixture.componentInstance;
    await fixture.whenStable();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
