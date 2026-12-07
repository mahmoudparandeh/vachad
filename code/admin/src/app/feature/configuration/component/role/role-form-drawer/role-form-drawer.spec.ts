import { ComponentFixture, TestBed } from '@angular/core/testing';
import { RoleFormDrawer } from './role-form-drawer';

describe('RoleFormDrawer', () => {
  let component: RoleFormDrawer;
  let fixture: ComponentFixture<RoleFormDrawer>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [RoleFormDrawer],
    }).compileComponents();

    fixture = TestBed.createComponent(RoleFormDrawer);
    component = fixture.componentInstance;
    await fixture.whenStable();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
