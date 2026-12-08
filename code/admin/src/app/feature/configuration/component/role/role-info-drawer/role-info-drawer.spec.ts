import { ComponentFixture, TestBed } from '@angular/core/testing';
import { RoleInfoDrawer } from './role-info-drawer';
import { buildPermissionCatalog } from '../../../../../core/testing/permission-catalog.factory';
import { buildManagedRole } from '../../../../../core/testing/access-control.factory';
import { RoleStatus } from '../../../model/role.enum';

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

  it('renders all 46 canonical Persian names in the original detail drawer', async () => {
    const permissions = buildPermissionCatalog();
    fixture.componentRef.setInput('role', { ...buildManagedRole({ permissions }), status: RoleStatus.Active });
    component.open.set(true);
    await fixture.whenStable();
    const text = document.body.textContent ?? '';
    expect(permissions.every(permission => text.includes(permission.name))).toBe(true);
    expect(text).not.toMatch(/personnel-companions|persons\.read|files\.upload|users\.restore/);
  });
});
