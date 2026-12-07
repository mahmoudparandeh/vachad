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
import { NzButtonComponent } from 'ng-zorro-antd/button';
import { NzDrawerModule } from 'ng-zorro-antd/drawer';
import { NzMessageService } from 'ng-zorro-antd/message';
import { finalize, takeUntil } from 'rxjs';
import { Action } from '../../../../../core/model/action';
import { IconComponent } from '../../../../../ui/icon/icon.component';
import { PersonnelFormValue } from '../../../model/personnel.model';
import { PersonnelService } from '../../../service/personnel';
import { PersonnelForm } from '../personnel-form/personnel-form';

@Component({
  imports: [IconComponent, NzDrawerModule, NzButtonComponent, PersonnelForm],
  selector: 'app-personnel-form-drawer',
  templateUrl: './personnel-form-drawer.html',
})
export class PersonnelFormDrawer {
  private readonly session = inject(SessionService);
  readonly open = model(false);
  readonly initialValue = input<PersonnelFormValue>();
  readonly upsert = output<Action>();
  protected readonly formId = 'personnel-form';
  protected readonly formRef = viewChild(PersonnelForm);
  protected readonly loading = signal(false);
  protected readonly submissionError = signal('');
  private readonly service = inject(PersonnelService);
  private readonly messages = inject(NzMessageService);
  private readonly destroyRef = inject(DestroyRef);
  private readonly errors = inject(ErrorHandler);

  onUpsert(value: PersonnelFormValue): void {
    if (this.loading() || !this.session.hasPermission('personnel.' + (this.initialValue()?.id ? 'update' : 'create'))) return;
    const id = this.initialValue()?.id;
    const creating = id === undefined;
    this.submissionError.set('');
    this.loading.set(true);
    const request = creating ? this.service.create(value) : this.service.update(id, value);
    request
      .pipe(
        takeUntil(this.session.requestsCancelled$),
        takeUntilDestroyed(this.destroyRef),
        finalize(() => this.loading.set(false)),
      )
      .subscribe({
        next: () => {
          this.messages.success(
            creating ? 'پرسنل باموفقیت ایجاد شد.' : 'پرسنل باموفقیت ویرایش شد.',
          );
          this.open.set(false);
          this.upsert.emit(creating ? 'create' : 'edit');
        },
        error: (error: unknown) => {
          this.submissionError.set(creating ? 'ایجاد پرسنل انجام نشد.' : 'ویرایش پرسنل انجام نشد.');
          this.errors.handleError(error);
        },
      });
  }
}
