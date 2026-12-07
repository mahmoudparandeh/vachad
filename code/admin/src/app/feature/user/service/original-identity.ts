import { effect, inject, Injectable, Signal, untracked, WritableSignal } from '@angular/core';
import { PersonEditor } from '../../../pattern/person-editor/person-editor';
import { identityInput, OriginalIdentityValue } from './original-person-adapter';

/** Binds shared Person rules to the retained form fields, without replacing their markup. */
@Injectable()
export class OriginalIdentity {
  readonly editor = inject(PersonEditor);
  private change?: (code: string) => void;
  connect<T extends OriginalIdentityValue & { id?: string | number }>(model: WritableSignal<T>, initial: Signal<T | undefined>): void {
    effect(() => {
      const value = initial();
      untracked(() => this.editor.initialize(value?.id ? 'edit' : 'create', value?.person ?? null));
    });
    effect(() => {
      const state = this.editor.state();
      const person = this.editor.value();
      if (state !== 'found') return;
      untracked(() => model.update(value => ({ ...value, nationalId: person.nationalCode, name: person.firstName, lastName: person.lastName, mobileNumber: person.phone,
        ...('fatherName' in value ? { fatherName: person.fatherName } : {}), ...('birthDate' in value ? { birthDate: person.birthDate } : {}),
        ...('gender' in value ? { gender: person.gender === 'MALE' ? 'Male' : person.gender === 'FEMALE' ? 'Female' : person.gender === 'OTHER' ? 'Other' : 'NotSpecified' } : {}),
      })));
    });
    this.change = code => {
      if (initial()?.id) return;
      this.editor.changeCode(code);
      model.update(value => ({ ...value, nationalId: this.editor.value().nationalCode, name: '', lastName: '', mobileNumber: '', ...('fatherName' in value ? { fatherName: '' } : {}), ...('birthDate' in value ? { birthDate: null } : {}), ...('gender' in value ? { gender: null } : {}) }));
    };
  }
  changeCodeFromEvent(event: Event): void { if (event.target instanceof HTMLInputElement) this.change?.(event.target.value); }
  prepare<T extends OriginalIdentityValue>(value: T): T | null {
    this.editor.attempted.set(true);
    if (this.editor.mode() === 'create' && !(this.editor.state() === 'found' || this.editor.state() === 'not-found' && !this.editor.identityLocked())) return null;
    return { ...value, identity: this.editor.state() === 'found' ? this.editor.createPerson() : identityInput(value) };
  }
}
