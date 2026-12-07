import { ComponentFixture, TestBed } from '@angular/core/testing';
import { CityFormDrawer } from './city-form-drawer';

describe('CityFormDrawer', () => {
  let component: CityFormDrawer;
  let fixture: ComponentFixture<CityFormDrawer>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [CityFormDrawer],
    }).compileComponents();

    fixture = TestBed.createComponent(CityFormDrawer);
    component = fixture.componentInstance;
    await fixture.whenStable();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
