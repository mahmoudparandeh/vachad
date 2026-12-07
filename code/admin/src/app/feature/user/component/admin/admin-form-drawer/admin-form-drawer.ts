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
} from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { NzAlertComponent } from 'ng-zorro-antd/alert';
import { NzButtonComponent } from 'ng-zorro-antd/button';
import { NzDrawerModule } from 'ng-zorro-antd/drawer';
import { NzMessageService } from 'ng-zorro-antd/message';
import { finalize, takeUntil } from 'rxjs';
import { ModeType } from '../../../../../core/model/crud-mode';
import { IconComponent } from '../../../../../ui/icon/icon.component';
import { USER_FORM_ID } from '../../../model/user.const';
import { UserFormValue } from '../../../model/user.model';
import { UserService } from '../../../service/user';
import { AdminForm } from '../admin-form/admin-form';

@Component({
  imports: [IconComponent, NzAlertComponent, NzDrawerModule, NzButtonComponent, AdminForm],
  selector: 'app-admin-form-drawer',
  templateUrl: './admin-form-drawer.html',
})
export class AdminFormDrawer {
  private readonly session = inject(SessionService);
  readonly open = model(false);
  readonly mode = input(ModeType.Create);
  readonly initialValue = input<UserFormValue>();
  readonly upsert = output();

  protected readonly formId = USER_FORM_ID;
  protected readonly ModeType = ModeType;
  protected readonly loading = signal(false);
  protected readonly submissionError = signal('');

  private readonly userService = inject(UserService);
  private readonly messageService = inject(NzMessageService);
  private readonly destroyRef = inject(DestroyRef);
  private readonly errorHandler = inject(ErrorHandler);

  onUpsert(data: UserFormValue): void {
    if (this.loading() || !this.session.hasPermission('users.' + (this.initialValue()?.id ? 'update' : 'create'))) return;
    const creating = this.mode() === ModeType.Create;
    const id = this.initialValue()?.id;
    const request = creating
      ? this.userService.create(data)
      : id === undefined
        ? undefined
        : this.userService.update(id, data);
    if (!request) return;

    this.submissionError.set('');
    this.loading.set(true);
    request
      .pipe(
        takeUntil(this.session.requestsCancelled$),
        takeUntilDestroyed(this.destroyRef),
        finalize(() => this.loading.set(false)),
      )
      .subscribe({
        next: () => {
          this.messageService.success(
            creating ? 'کاربر باموفقیت ایجاد شد.' : 'کاربر باموفقیت ویرایش شد.',
          );
          this.open.set(false);
          if (id === this.session.userSignal()?.id) void this.session.refreshAuthority();
          this.upsert.emit();
        },
        error: (error: unknown) => {
          this.submissionError.set(creating ? 'ایجاد کاربر انجام نشد.' : 'ویرایش کاربر انجام نشد.');
          this.errorHandler.handleError(error);
        },
      });
  }
}
