import { Component, inject, input } from '@angular/core';
import { NzModalRef } from 'ng-zorro-antd/modal';
import { IconComponent } from '../../icon/icon.component';

@Component({
  selector: 'app-modal-header',
  imports: [IconComponent],
  templateUrl: './modal-header.component.html',
  styleUrl: './modal-header.component.less',
})
export class ModalHeaderComponent {
  title = input.required<string>();
  private readonly modalRef = inject(NzModalRef);

  closeModal(): void {
    this.modalRef.close();
  }
}
