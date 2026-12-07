import { ComponentFixture, TestBed } from '@angular/core/testing';
import { RoleContainer } from './role-container';

describe('RoleContainer', () => {
  let component: RoleContainer;
  let fixture: ComponentFixture<RoleContainer>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [RoleContainer],
    }).compileComponents();

    fixture = TestBed.createComponent(RoleContainer);
    component = fixture.componentInstance;
    await fixture.whenStable();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
