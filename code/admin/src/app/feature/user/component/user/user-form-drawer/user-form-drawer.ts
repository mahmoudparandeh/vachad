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
import { finalize } from 'rxjs';
import { ModeType } from '../../../../../core/model/crud-mode';
import { IconComponent } from '../../../../../ui/icon/icon.component';
import { USER_FORM_ID } from '../../../model/user.const';
import { UserFormValue } from '../../../model/user.model';
import { UserService } from '../../../service/user';
import { UserForm } from '../../../../../pattern/user-form/user-form';

@Component({
  imports: [IconComponent, NzAlertComponent, NzDrawerModule, NzButtonComponent, UserForm],
  selector: 'app-user-form-drawer',
  templateUrl: './user-form-drawer.html',
})
export class UserFormDrawer {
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
    if (this.loading()) return;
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
        takeUntilDestroyed(this.destroyRef),
        finalize(() => this.loading.set(false)),
      )
      .subscribe({
        next: () => {
          this.messageService.success(
            creating ? 'کاربر باموفقیت ایجاد شد.' : 'کاربر باموفقیت ویرایش شد.',
          );
          this.open.set(false);
          this.upsert.emit();
        },
        error: (error: unknown) => {
          this.submissionError.set(
            creating ? 'ایجاد کاربر انجام نشد.' : 'ویرایش کاربر انجام نشد.',
          );
          this.errorHandler.handleError(error);
        },
      });
  }
}
