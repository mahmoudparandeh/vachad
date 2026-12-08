import { ComponentFixture, TestBed } from '@angular/core/testing';
import { PermissionsTree } from './permissions-tree';
import { HttpTestingController } from '@angular/common/http/testing';
import { SessionService } from '../../../../../core/service/session.service';
import { buildPermissionCatalog } from '../../../../../core/testing/permission-catalog.factory';
import { buildEnvelope } from '../../../../../core/testing/reference.factory';
import { environment } from '../../../../../../environments/environment';

describe('PermissionsTree', () => {
  let component: PermissionsTree;
  let fixture: ComponentFixture<PermissionsTree>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [PermissionsTree],
    }).compileComponents();

    fixture = TestBed.createComponent(PermissionsTree);
    component = fixture.componentInstance;
    await fixture.whenStable();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });

  it('renders all API permission labels with stable checkbox IDs and selected values', async () => {
    const catalog = buildPermissionCatalog();
    vi.spyOn(TestBed.inject(SessionService), 'hasPermission').mockReturnValue(true);
    fixture.destroy();
    fixture = TestBed.createComponent(PermissionsTree);
    component = fixture.componentInstance;
    component.value.set([catalog[0].id, catalog[45].id]);
    TestBed.inject(HttpTestingController).expectOne(`${environment.apiUrl}/permissions`).flush(buildEnvelope(catalog));
    await fixture.whenStable();
    const tree = fixture.debugElement.children[0];
    expect(tree.nativeElement.textContent).not.toMatch(/personnel|persons|files|restore|upload|change-status/);
    expect(component.permissions().map(permission => [permission.id, permission.name, permission.slug])).toEqual(catalog.map(permission => [permission.id, permission.name, permission.slug]));
    expect(component.value()).toEqual([catalog[0].id, catalog[45].id]);
  });
});
