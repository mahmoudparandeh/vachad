import { Component, inject, signal } from '@angular/core';
import { NzButtonComponent } from 'ng-zorro-antd/button';
import { NzMessageService } from 'ng-zorro-antd/message';
import { NZ_MODAL_DATA, NzModalRef } from 'ng-zorro-antd/modal';
import { finalize } from 'rxjs';
import { DeletableService } from '../../core/model/delete-service.interface';
import { ConfigStore } from '../../core/store/config.store';
import { BottomSheetRef } from '../bottom-sheet/bootm-sheet-ref';
import { ModalHeaderComponent } from '../modal/modal-header/modal-header.component';

@Component({
  selector: 'app-confirm',
  imports: [ModalHeaderComponent, NzButtonComponent],
  templateUrl: './confirm.component.html',
  styleUrl: './confirm.component.less',
})
export class ConfirmComponent {
  btnLoading = signal(false);
  protected readonly configStore = inject(ConfigStore);
  protected readonly modalData: {
    title: string;
    text: string;
    id: number;
    service: DeletableService;
  } = inject(NZ_MODAL_DATA);
  private readonly modalRef = inject(NzModalRef);
  private readonly bottomSheetRef = inject(BottomSheetRef, { optional: true });
  private readonly messageService = inject(NzMessageService);

  onCancel(): void {
    if (this.configStore.isMobile()) {
      this.bottomSheetRef?.dismiss();
    } else {
      this.modalRef.close();
    }
  }

  onConfirm(): void {
    this.btnLoading.set(true);
    this.modalData.service
      .delete(this.modalData.id)
      .pipe(finalize(() => this.btnLoading.set(false)))
      .subscribe(() => {
        this.messageService.success('عملیات با موفقیت انجام شد');
        if (this.configStore.isMobile()) {
          this.bottomSheetRef?.dismiss(true);
        } else {
          this.modalRef.close(true);
        }
      });
  }
}
