import { ComponentFixture, TestBed } from '@angular/core/testing';
import { CityActionBar } from './city-action-bar';

describe('CityActionBar', () => {
  let component: CityActionBar;
  let fixture: ComponentFixture<CityActionBar>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [CityActionBar],
    }).compileComponents();

    fixture = TestBed.createComponent(CityActionBar);
    component = fixture.componentInstance;
    await fixture.whenStable();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
