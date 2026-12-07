import { ComponentFixture, TestBed } from '@angular/core/testing';
import { RoleContainer } from './role-container';
import { HttpTestingController } from '@angular/common/http/testing';
import { environment } from '../../../../../../environments/environment';
import { SessionService } from '../../../../../core/service/session.service';
import { buildManagedRole } from '../../../../../core/testing/access-control.factory';
import { buildEnvelope } from '../../../../../core/testing/reference.factory';
import { RoleStatus } from '../../../model/role.enum';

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

  it('preserves the loaded inactive status when reopening the original edit drawer', () => {
    const role = buildManagedRole({ status: false, permissions: [] });
    vi.spyOn(TestBed.inject(SessionService), 'hasPermission').mockReturnValue(true);
    component.onRoleAction({ action: 'edit', role: { ...role, description: '', permissions: [], status: RoleStatus.Deactive } });
    TestBed.inject(HttpTestingController).expectOne(`${environment.apiUrl}/roles/${role.id}`).flush(buildEnvelope(role));
    expect(component.selectedRole()?.status).toBe(RoleStatus.Deactive);
    expect(component.newDrawerOpen()).toBe(true);
  });
});
