import { ComponentFixture, TestBed } from '@angular/core/testing';
import { FieldContainer } from './field-container';

describe('FieldContainer', () => {
  let component: FieldContainer;
  let fixture: ComponentFixture<FieldContainer>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [FieldContainer],
    }).compileComponents();

    fixture = TestBed.createComponent(FieldContainer);
    component = fixture.componentInstance;
    await fixture.whenStable();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
