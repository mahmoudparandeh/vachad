import { Component, computed, inject, signal } from '@angular/core';
import { NzTabsModule } from 'ng-zorro-antd/tabs';
import { CompanyContainer } from '../../component/company/company-container/company-container';
import { RoleContainer } from '../../component/role/role-container/role-container';
import { UnitContainer } from '../../component/unit/unit-container/unit-container';
import { PostContainer } from '../../component/post/post-container/post-container';
import { FieldContainer } from '../../component/field/field-container/field-container';
import { CityContainer } from '../../component/city/city-container/city-container';
import { SessionService } from '../../../../core/service/session.service';

@Component({
  imports: [
    NzTabsModule,
    CompanyContainer,
    UnitContainer,
    PostContainer,
    FieldContainer,
    RoleContainer,
    CityContainer,
  ],
  selector: 'app-configuration',
  templateUrl: './configuration.html',
})
export class Configuration {
  private readonly session = inject(SessionService);
  readonly tabs = computed(() => [
    { key: 'company', label: 'شرکت', permission: 'companies.read' },
    { key: 'unit', label: 'واحد', permission: 'units.read' },
    { key: 'position', label: 'سمت', permission: 'positions.read' },
    { key: 'city', label: 'شهر', permission: 'cities.read' },
    { key: 'field', label: 'رشته', permission: 'fields.read' },
    { key: 'role', label: 'نقش', permission: 'roles.read' },
  ].filter((tab) => this.session.hasPermission(tab.permission)));

  selectedIndex = signal(0);
}
