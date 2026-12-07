import { SessionService } from '../../../../../core/service/session.service';
import { mapApiError } from '../../../../../core/api/api-error';
import {
  Component,
  DestroyRef,
  ErrorHandler,
  inject,
  input,
  model,
  output,
  signal,
  viewChild,
} from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { NzMessageService } from 'ng-zorro-antd/message';
import { finalize, takeUntil } from 'rxjs';

import { NzButtonComponent } from 'ng-zorro-antd/button';
import { NzDrawerModule } from 'ng-zorro-antd/drawer';
import { IconComponent } from '../../../../../ui/icon/icon.component';
import { RelatedPersonnelFormValue } from '../../../model/related-personnel.model';
import { RelatedPersonnelService } from '../../../service/related-personnel';
import { RelationForm } from '../relation-form/relation-form';

@Component({
  imports: [IconComponent, NzDrawerModule, NzButtonComponent, RelationForm],
  selector: 'app-relation-form-drawer',
  templateUrl: './relation-form-drawer.html',
})
export class RelationFormDrawer {
  private readonly session = inject(SessionService);
  readonly open = model(false);
  readonly initialValue = input<RelatedPersonnelFormValue>();
  readonly parentId = input<string | number>();
  readonly upsert = output<string | number>();
  protected readonly formId = 'personnel-form';
  protected readonly formRef = viewChild(RelationForm);
  protected readonly loading = signal(false);
  protected readonly submissionError = signal('');
  private readonly service = inject(RelatedPersonnelService);
  private readonly messages = inject(NzMessageService);
  private readonly destroyRef = inject(DestroyRef);
  private readonly errors = inject(ErrorHandler);

  onUpsert(value: RelatedPersonnelFormValue): void {
    if (this.loading() || !this.session.hasPermission('personnel-companions.' + (this.initialValue()?.id ? 'update' : 'create'))) return;
    const id = this.initialValue()?.id;
    const creating = id === undefined;
    this.submissionError.set('');
    this.loading.set(true);
    const request = creating
      ? this.service.create({ ...value, ...{ parentId: this.parentId()! } })
      : this.service.update(id, { ...value, ...{ parentId: this.parentId()! } });
    request
      .pipe(
        takeUntil(this.session.requestsCancelled$),
        takeUntilDestroyed(this.destroyRef),
        finalize(() => this.loading.set(false)),
      )
      .subscribe({
        next: () => {
          this.messages.success(
            creating ? 'همراه پرسنل باموفقیت ایجاد شد.' : 'همراه پرسنل باموفقیت ویرایش شد.',
          );
          this.open.set(false);
          this.upsert.emit(this.parentId()!);
        },
        error: (error: unknown) => {
          this.submissionError.set(
            creating ? 'ایجاد همراه پرسنل انجام نشد.' : 'ویرایش همراه پرسنل انجام نشد.',
          );
          this.errors.handleError(error);
        },
      });
  }
}
