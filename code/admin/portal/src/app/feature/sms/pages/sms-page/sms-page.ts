import { ChangeDetectionStrategy, Component, computed, inject, signal } from '@angular/core';
import { disabled, form, FormField, maxLength, required } from '@angular/forms/signals';
import { NzButtonModule } from 'ng-zorro-antd/button';
import { NzInputModule } from 'ng-zorro-antd/input';
import { NzSelectModule } from 'ng-zorro-antd/select';
import { DataTable } from '../../../../ui/data-table/data-table';
import { SmsStore } from '../../store/sms.store';
import type { SmsRequest, SmsLogQuery } from '../../../../core/sms/sms-api';
import { display } from '../../../../core/domain/presentation';
import { valueLabels } from '../../../../core/domain/catalog';
import type { SmsDraft, SmsLogFilters } from '../../models/sms-draft';
@Component({
  selector: 'vc-sms-page',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [FormField, NzButtonModule, NzInputModule, NzSelectModule, DataTable],
  providers: [SmsStore],
  templateUrl: './sms-page.html',
})
export class SmsPage {
  readonly store = inject(SmsStore);
  readonly labels = valueLabels;
  readonly submitted = signal(false);
  readonly validation = signal('');
  readonly categories: readonly SmsRequest['category'][] = [
    'LOGIN',
    'MOBILE_NUMBER_CHANGE',
    'CLUB_ENTRY',
    'POOL_ENTRY',
    'RECREATIONAL_CENTER_ENTRY',
    'SYSTEM_NOTIFICATION',
  ];
  readonly format = display;
  readonly statuses: readonly NonNullable<NonNullable<SmsLogQuery>['status']>[] = [
    'PENDING',
    'SENDING',
    'SENT',
    'FAILED',
    'UNKNOWN',
    'SKIPPED',
  ];
  readonly logValues = signal<SmsLogFilters>({ category: null, status: null });
  readonly logForm = form(this.logValues);
  readonly resultRows = computed(
    () =>
      this.store
        .result()
        ?.results.map((item, index) => ({
          id: String(index),
          cells: [
            { text: this.render(item, 'userId'), direction: 'ltr' as const },
            { text: this.render(item, 'status'), status: true },
          ],
        })) ?? [],
  );
  readonly logRows = computed(() =>
    this.store
      .entities()
      .map((log) => ({
        id: log.id,
        cells: [
          { text: this.labels[log.category] },
          { text: this.labels[log.status], status: true },
          { text: this.format(log.phone), direction: 'ltr' as const },
          { text: String(log.attempts) },
          { text: this.format(log.createdAt, 'createdAt') },
        ],
      })),
  );
  applyLogFilters(event?: Event): void {
    event?.preventDefault();
    const value = this.logValues();
    this.store.logs({ category: value.category ?? undefined, status: value.status ?? undefined });
  }
  readonly draft = signal<SmsDraft>({ users: '', message: '', accountType: 'ADMIN', category: 'SYSTEM_NOTIFICATION' });
  readonly form = form(this.draft, (path) => {
    required(path.users);
    required(path.message);
    maxLength(path.message, 1800);
    disabled(path, () => this.store.sending());
  });
  private fingerprint = '';
  private key = '';
  constructor() {
    this.store.logs({});
  }
  send(event: Event): void {
    event.preventDefault();
    this.submitted.set(true);
    this.form().markAsTouched();
    if (this.form().invalid() || this.store.sending()) {
      this.form().errorSummary()[0]?.fieldTree().focusBoundControl();
      return;
    }
    const value = this.draft();
    const userIds = value.users.split(/[\s,،]+/).filter(Boolean);
    if (
      !userIds.length ||
      userIds.length > 100 ||
      new Set(userIds).size !== userIds.length ||
      userIds.some(
        (id) =>
          !/^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(id),
      )
    ) {
      this.validation.set('شناسه‌ها باید معتبر، غیرتکراری و بین ۱ تا ۱۰۰ حساب باشند.');
      return;
    }
    this.validation.set('');
    const body: SmsRequest = {
      userIds,
      message: value.message,
      category: value.category,
      accountType: value.accountType,
    };
    if (!window.confirm('پیامک برای ' + userIds.length + ' حساب ارسال شود؟')) return;
    const fingerprint = JSON.stringify(body);
    if (this.fingerprint !== fingerprint) {
      this.fingerprint = fingerprint;
      this.key = crypto.randomUUID();
    }
    this.store.send({ body, key: this.key });
  }
  render(value: unknown, key: string): string {
    if (value && typeof value === 'object' && key in value) return display(Reflect.get(value, key));
    return '—';
  }
}
