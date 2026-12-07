import { inject, Service } from '@angular/core';
import { NzDrawerService } from 'ng-zorro-antd/drawer';
import { NzModalService } from 'ng-zorro-antd/modal';
import { map, Observable } from 'rxjs';
import { ConfirmContent } from '../component/confirm-content/confirm-content';
import { ConfirmContext, ResolvedConfirmConfig } from '../model/confirm.model';

export abstract class ConfirmPresenter {
  abstract present(config: ResolvedConfirmConfig): Observable<boolean>;
}

@Service()
export class ModalConfirmPresenter extends ConfirmPresenter {
  private readonly modal = inject(NzModalService);

  present(config: ResolvedConfirmConfig): Observable<boolean> {
    const context: ConfirmContext = { config, close: (result) => ref.close(result) };

    const ref = this.modal.create<ConfirmContent, ConfirmContext, boolean>({
      nzContent: ConfirmContent,
      nzData: context,
      nzFooter: null,
      nzClosable: false,
      nzCentered: true,
      nzWidth: 400,
      nzMaskClosable: true,
    });

    // Esc / mask click close with undefined, which means "not confirmed"
    return ref.afterClose.pipe(map((result) => result === true));
  }
}

@Service()
export class DrawerConfirmPresenter extends ConfirmPresenter {
  private readonly drawer = inject(NzDrawerService);

  present(config: ResolvedConfirmConfig): Observable<boolean> {
    const context: ConfirmContext = { config, close: (result) => ref.close(result) };

    const ref = this.drawer.create<ConfirmContent, ConfirmContext, boolean>({
      nzContent: ConfirmContent,
      nzData: context,
      nzPlacement: 'bottom',
      nzHeight: 'auto',
      nzClosable: false,
      nzTitle: undefined,
      nzMaskClosable: true,
      nzWrapClassName: 'confirm-drawer',
    });

    return ref.afterClose.pipe(map((result) => result === true));
  }
}
