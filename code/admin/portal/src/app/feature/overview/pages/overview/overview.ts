import { ChangeDetectionStrategy, Component, computed, inject } from '@angular/core';
import { RouterLink } from '@angular/router';
import { NzIconModule } from 'ng-zorro-antd/icon';
import { Session } from '../../../../core/auth/session';
import { resources } from '../../../../core/domain/catalog';
@Component({
  selector: 'vc-overview',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [RouterLink, NzIconModule],
  templateUrl: './overview.html',
})
export class Overview {
  readonly session = inject(Session);
  readonly available = computed(() =>
    resources.filter((resource) => this.session.can(resource.permission)),
  );
}
