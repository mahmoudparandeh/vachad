import { Directionality } from '@angular/cdk/bidi';
import { Component, inject } from '@angular/core';
import { NzButtonComponent } from 'ng-zorro-antd/button';
import { NZ_DRAWER_DATA } from 'ng-zorro-antd/drawer';
import { NZ_MODAL_DATA } from 'ng-zorro-antd/modal';
import { ConfirmContext } from '../../model/confirm.model';

function injectConfirmContext(): ConfirmContext {
  const context =
    inject<ConfirmContext | null>(NZ_MODAL_DATA, { optional: true }) ??
    inject<ConfirmContext | null>(NZ_DRAWER_DATA, { optional: true });

  if (!context) {
    throw new Error('ConfirmContentComponent must be opened through ConfirmService');
  }
  return context;
}

@Component({
  imports: [NzButtonComponent],
  selector: 'app-confirm-content',
  templateUrl: './confirm-content.html',
  host: { class: 'block', '[attr.dir]': 'direction' },
})
export class ConfirmContent {
  private readonly context = injectConfirmContext();

  protected readonly config = this.context.config;
  protected readonly direction = inject(Directionality).value;

  protected close(result: boolean): void {
    this.context.close(result);
  }
}
