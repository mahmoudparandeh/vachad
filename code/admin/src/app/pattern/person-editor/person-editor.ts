import { computed, DestroyRef, inject, Injectable, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { disabled, form, maxLength, readonly as readonlyField, required, validate } from '@angular/forms/signals';
import { finalize, Subscription, takeUntil } from 'rxjs';
import { mapApiError } from '../../core/api/api-error';
import type { PersonInputDto, PersonResponseDto, UpdatePersonInputDto } from '../../core/api/generated-contracts';
import { PersonService } from '../../core/service/person.service';
import { SessionService } from '../../core/service/session.service';
import { isValidMobile, toEnglishDigits } from '../../core/util/auth.helper';
import { dateFromApi } from '../../core/util/persian-date';

export type PersonDraft = {
  nationalCode: string; firstName: string; lastName: string; fatherName: string;
  phone: string; gender: NonNullable<PersonInputDto['gender']>; birthDate: string | null;
};
export type LookupState = 'idle' | 'invalid' | 'loading' | 'found' | 'not-found' | 'error';
const emptyPerson = (): PersonDraft => ({ nationalCode: '', firstName: '', lastName: '', fatherName: '', phone: '', gender: 'NOT_SPECIFIED', birthDate: '' });

export function personDraft(person: PersonResponseDto): PersonDraft {
  return { nationalCode: person.nationalCode, firstName: person.firstName, lastName: person.lastName, fatherName: person.fatherName ?? '', phone: person.phone ?? '', gender: person.gender ?? 'NOT_SPECIFIED', birthDate: person.birthDate ?? '' };
}

/** One editor per business drawer. It never creates a Person separately. */
@Injectable()
export class PersonEditor {
  private readonly service = inject(PersonService);
  private readonly session = inject(SessionService);
  private readonly destroyRef = inject(DestroyRef);
  private pending?: Subscription;
  private requestVersion = 0;
  private resolvedCode = '';
  private readonly original = signal<PersonResponseDto | null>(null);
  readonly mode = signal<'create' | 'edit' | 'view'>('create');
  readonly value = signal<PersonDraft>(emptyPerson());
  readonly state = signal<LookupState>('idle');
  readonly error = signal('');
  readonly attempted = signal(false);
  readonly canRead = computed(() => this.session.hasPermission('persons.read'));
  readonly identityLocked = computed(() => this.mode() === 'view' || (this.mode() === 'create' ? this.state() !== 'not-found' || !this.session.hasPermission('persons.create') : !this.session.hasPermission('persons.update')));
  readonly fields = form(this.value, path => {
    readonlyField(path.nationalCode, { when: () => this.mode() !== 'create' });
    for (const key of ['firstName', 'lastName', 'fatherName', 'phone', 'birthDate'] as const) readonlyField(path[key], { when: () => this.identityLocked() });
    disabled(path.gender, { when: () => this.identityLocked() });
    required(path.firstName, { message: 'نام الزامی است.' });
    required(path.lastName, { message: 'نام خانوادگی الزامی است.' });
    maxLength(path.firstName, 120); maxLength(path.lastName, 120); maxLength(path.fatherName, 120);
    validate(path.phone, ({ value }) => !value() || isValidMobile(toEnglishDigits(value())) ? undefined : { kind: 'phone', message: 'شماره همراه باید ۱۱ رقم و با ۰۹ شروع شود.' });
    validate(path.birthDate, ({ value }) => !value() || dateFromApi(value()) ? undefined : { kind: 'date', message: 'تاریخ تولد معتبر نیست.' });
  });
  readonly ready = computed(() => {
    if (this.mode() !== 'create') return !!this.original() && (this.identityLocked() || this.validIdentity());
    return this.canRead() && this.resolvedCode === this.value().nationalCode &&
      (this.state() === 'found' || (this.state() === 'not-found' && this.session.hasPermission('persons.create') && this.validIdentity()));
  });

  constructor() {
    this.session.contextChanged$.pipe(takeUntilDestroyed()).subscribe(() => this.reset());
    this.destroyRef.onDestroy(() => this.pending?.unsubscribe());
  }

  initialize(mode: 'create' | 'edit' | 'view', person: PersonResponseDto | null = null): void {
    this.reset(); this.mode.set(mode); this.original.set(person);
    if (person) this.value.set(personDraft(person));
  }
  reset(): void {
    this.requestVersion++; this.pending?.unsubscribe(); this.resolvedCode = '';
    this.original.set(null); this.value.set(emptyPerson()); this.state.set('idle'); this.error.set(''); this.attempted.set(false);
  }
  changeCode(code: string): void {
    if (this.mode() !== 'create') return;
    const normalized = toEnglishDigits(code).trim();
    if (normalized === this.value().nationalCode) return;
    this.requestVersion++; this.pending?.unsubscribe(); this.resolvedCode = '';
    this.value.set({ ...emptyPerson(), nationalCode: normalized });
    this.state.set(normalized && !/^\d{10}$/.test(normalized) ? 'invalid' : 'idle'); this.error.set('');
  }
  lookup(): void {
    const code = this.value().nationalCode;
    if (this.mode() !== 'create' || !this.canRead() || this.state() === 'loading') return;
    if (!/^\d{10}$/.test(code)) { this.state.set('invalid'); return; }
    if (this.resolvedCode === code && (this.state() === 'found' || this.state() === 'not-found')) return;
    const version = ++this.requestVersion;
    this.pending?.unsubscribe(); this.state.set('loading'); this.error.set('');
    this.pending = this.service.lookup(code).pipe(takeUntil(this.session.requestsCancelled$), takeUntilDestroyed(this.destroyRef), finalize(() => {
      if (version === this.requestVersion && this.state() === 'loading') this.state.set('idle');
    })).subscribe({
      next: result => {
        if (version !== this.requestVersion || code !== this.value().nationalCode) return;
        this.resolvedCode = code;
        if (result.exists && result.person) { this.value.set(personDraft(result.person)); this.state.set('found'); }
        else if (!result.exists && !result.person) this.state.set('not-found');
        else { this.state.set('error'); this.error.set('پاسخ استعلام کامل نیست؛ دوباره تلاش کنید.'); }
      },
      error: (error: unknown) => { if (version === this.requestVersion) { this.state.set('error'); this.error.set(mapApiError(error).message); } },
    });
  }
  createPerson(): PersonInputDto {
    const value = this.value();
    return { nationalCode: value.nationalCode, firstName: value.firstName.trim(), lastName: value.lastName.trim(), fatherName: value.fatherName.trim() || null, phone: toEnglishDigits(value.phone).trim() || null, gender: value.gender, birthDate: value.birthDate || null };
  }
  changes(): UpdatePersonInputDto | undefined {
    const original = this.original();
    if (!original || !this.session.hasPermission('persons.update') || this.mode() !== 'edit') return undefined;
    const value = this.createPerson();
    const changes: UpdatePersonInputDto = {};
    if (value.firstName !== original.firstName) changes.firstName = value.firstName;
    if (value.lastName !== original.lastName) changes.lastName = value.lastName;
    if (value.fatherName !== original.fatherName) changes.fatherName = value.fatherName;
    if (value.phone !== original.phone) changes.phone = value.phone;
    if (value.gender !== (original.gender ?? 'NOT_SPECIFIED')) changes.gender = value.gender;
    if (value.birthDate !== original.birthDate) changes.birthDate = value.birthDate;
    return Object.keys(changes).length ? changes : undefined;
  }
  private validIdentity(): boolean {
    const value = this.value();
    return !!value.firstName.trim() && !!value.lastName.trim() && this.fields().valid();
  }
}
