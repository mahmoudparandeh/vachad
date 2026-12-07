import { ComponentFixture, TestBed } from '@angular/core/testing';
import { FieldFormDrawer } from './field-form-drawer';

describe('FieldFormDrawer', () => {
  let component: FieldFormDrawer;
  let fixture: ComponentFixture<FieldFormDrawer>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [FieldFormDrawer],
    }).compileComponents();

    fixture = TestBed.createComponent(FieldFormDrawer);
    component = fixture.componentInstance;
    await fixture.whenStable();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
