import { ComponentFixture, TestBed } from '@angular/core/testing';
import { FieldInfoDrawer } from './field-info-drawer';

describe('FieldInfoDrawer', () => {
  let component: FieldInfoDrawer;
  let fixture: ComponentFixture<FieldInfoDrawer>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [FieldInfoDrawer],
    }).compileComponents();

    fixture = TestBed.createComponent(FieldInfoDrawer);
    component = fixture.componentInstance;
    await fixture.whenStable();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
