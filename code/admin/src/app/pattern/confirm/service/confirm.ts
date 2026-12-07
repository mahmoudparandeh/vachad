import { Service } from '@angular/core';

import { BreakpointObserver } from '@angular/cdk/layout';
import { inject } from '@angular/core';
import { Observable, take } from 'rxjs';
import { ConfirmConfig, ResolvedConfirmConfig } from '../model/confirm.model';
import { DrawerConfirmPresenter, ModalConfirmPresenter } from './confirm-presenter';

// Tailwind `md` is 48rem (768px); below it we use the drawer
const MOBILE_QUERY = '(max-width: 767.98px)';

const DEFAULTS: Omit<ResolvedConfirmConfig, 'title'> = {
  confirmText: 'تأیید',
  cancelText: 'انصراف',
  variant: 'default',
};

@Service()
export class ConfirmService {
  private readonly breakpoints = inject(BreakpointObserver);
  private readonly modalPresenter = inject(ModalConfirmPresenter);
  private readonly drawerPresenter = inject(DrawerConfirmPresenter);

  /** Emits once: true if confirmed, false if cancelled or dismissed */
  confirm(config: ConfirmConfig): Observable<boolean> {
    const resolved: ResolvedConfirmConfig = { ...DEFAULTS, ...config };
    const presenter = this.breakpoints.isMatched(MOBILE_QUERY)
      ? this.drawerPresenter
      : this.modalPresenter;

    return presenter.present(resolved).pipe(take(1));
  }
}
