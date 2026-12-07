import { ComponentFixture, TestBed } from '@angular/core/testing';
import { FieldActionBar } from './field-action-bar';

describe('FieldActionBar', () => {
  let component: FieldActionBar;
  let fixture: ComponentFixture<FieldActionBar>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [FieldActionBar],
    }).compileComponents();

    fixture = TestBed.createComponent(FieldActionBar);
    component = fixture.componentInstance;
    await fixture.whenStable();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
