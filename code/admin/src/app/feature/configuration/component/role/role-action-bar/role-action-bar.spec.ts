import { ComponentFixture, TestBed } from '@angular/core/testing';
import { RoleActionBar } from './role-action-bar';

describe('RoleActionBar', () => {
  let component: RoleActionBar;
  let fixture: ComponentFixture<RoleActionBar>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [RoleActionBar],
    }).compileComponents();

    fixture = TestBed.createComponent(RoleActionBar);
    component = fixture.componentInstance;
    await fixture.whenStable();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
