import { ComponentFixture, TestBed } from '@angular/core/testing';
import { RoleInfoDrawer } from './role-info-drawer';

describe('RoleInfoDrawer', () => {
  let component: RoleInfoDrawer;
  let fixture: ComponentFixture<RoleInfoDrawer>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [RoleInfoDrawer],
    }).compileComponents();

    fixture = TestBed.createComponent(RoleInfoDrawer);
    component = fixture.componentInstance;
    await fixture.whenStable();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
