import { DestroyRef, inject, Injectable } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { NzMessageService } from 'ng-zorro-antd/message';
import { NzModalService } from 'ng-zorro-antd/modal';
import { SessionService } from '../../../core/service/session.service';
import { ImportExport } from '../component/import-export/import-export';
import type { ImportExportData, ImportExportResult } from '../model/import-export.model';

type SheetRow = Record<string, string>;
@Injectable()
export class DirectorySpreadsheet {
  private readonly modal = inject(NzModalService);
  private readonly session = inject(SessionService);
  private readonly message = inject(NzMessageService);
  private readonly destroyRef = inject(DestroyRef);
  open(title: string, rows: SheetRow[], headers: Record<string, string>): void {
    const modal = this.modal.create<ImportExport<SheetRow>, ImportExportData<SheetRow>, ImportExportResult<SheetRow>>({
      nzTitle: `درون‌ریزی / برون‌ریزی ${title}`, nzContent: ImportExport, nzDirection: 'rtl', nzFooter: null, nzWidth: 'min(720px, calc(100vw - 32px))',
      nzData: { rows, columns: Object.entries(headers).map(([key, header]) => ({ key, header, type: 'string' as const })), exportOptions: { fileName: title, sheetName: title, rtl: true }, importConfirmationNotice: 'درون‌ریزی فقط بررسی محلی است؛ هیچ ردیفی خودکار در سرور ذخیره نمی‌شود.' },
    });
    modal.afterClose.pipe(takeUntilDestroyed(this.destroyRef)).subscribe(result => { if (result?.action === 'import') this.message.info('ردیف‌ها بررسی شدند؛ هیچ داده‌ای در سرور ثبت نشد.'); });
    const cancelled = this.session.contextChanged$.pipe(takeUntilDestroyed(this.destroyRef)).subscribe(() => modal.destroy());
    modal.afterClose.pipe(takeUntilDestroyed(this.destroyRef)).subscribe(() => cancelled.unsubscribe());
    this.destroyRef.onDestroy(() => modal.destroy());
  }
}
