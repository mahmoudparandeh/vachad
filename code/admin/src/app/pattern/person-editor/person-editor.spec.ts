import { TestBed } from '@angular/core/testing';
import { of, Subject, throwError } from 'rxjs';
import { describe, beforeEach, it, expect, vi } from 'vitest';
import type { PersonLookupResponseDto, PersonResponseDto } from '../../core/api/generated-contracts';
import { PersonService } from '../../core/service/person.service';
import { SessionService } from '../../core/service/session.service';
import { PersonEditor } from './person-editor';

const buildPerson = (overrides: Partial<PersonResponseDto> = {}): PersonResponseDto => ({ id: '01900000-0000-4000-8000-000000000001', nationalCode: '0012345679', firstName: 'شخص', lastName: 'آزمایشی', fatherName: null, phone: null, gender: null, birthDate: '2000-02-29', ...overrides });

describe('PersonEditor', () => {
  let editor: PersonEditor;
  let permissions: Set<string>;
  let lookup: ReturnType<typeof vi.fn>;
  beforeEach(() => {
    permissions = new Set(['persons.read', 'persons.create', 'persons.update']);
    lookup = vi.fn(() => of<PersonLookupResponseDto>({ exists: false, person: null }));
    TestBed.configureTestingModule({ providers: [PersonEditor, { provide: PersonService, useValue: { lookup } }, { provide: SessionService, useValue: { hasPermission: (permission: string) => permissions.has(permission), requestsCancelled$: new Subject<void>(), contextChanged$: new Subject<void>() } }] });
    editor = TestBed.inject(PersonEditor);
  });
  it('normalizes Persian digits and preserves leading zeroes in the lookup', () => {
    editor.changeCode('۰۰۱۲۳۴۵۶۷۹'); editor.lookup();
    expect(lookup).toHaveBeenCalledWith('0012345679'); expect(editor.state()).toBe('not-found');
  });
  it('never requests an incomplete national code', () => {
    editor.changeCode('۱۲۳'); editor.lookup(); expect(lookup).not.toHaveBeenCalled(); expect(editor.ready()).toBe(false);
  });
  it('populates and locks existing authoritative identity', () => {
    lookup.mockReturnValue(of({ exists: true, person: buildPerson() }));
    editor.changeCode('0012345679'); editor.lookup();
    expect(editor.value().firstName).toBe('شخص'); expect(editor.identityLocked()).toBe(true); expect(editor.ready()).toBe(true);
    expect(editor.createPerson().birthDate).toBe('2000-02-29');
  });
  it('does not treat a network failure as a missing person and permits retry', () => {
    lookup.mockReturnValueOnce(throwError(() => new Error('network')));
    editor.changeCode('0012345679'); editor.lookup();
    expect(editor.state()).toBe('error'); expect(editor.ready()).toBe(false);
    editor.lookup(); expect(editor.state()).toBe('not-found');
  });
  it('invalidates stale identity and ignores late responses after the code changes', () => {
    const pending = new Subject<PersonLookupResponseDto>(); lookup.mockReturnValue(pending);
    editor.changeCode('0012345679'); editor.lookup(); editor.changeCode('0012345687');
    pending.next({ exists: true, person: buildPerson() });
    expect(editor.state()).toBe('idle'); expect(editor.value().firstName).toBe(''); expect(editor.ready()).toBe(false);
  });
  it('omits the entire person patch without identity update permission', () => {
    permissions.delete('persons.update'); editor.initialize('edit', buildPerson());
    editor.value.update(value => ({ ...value, firstName: 'تغییر' }));
    expect(editor.changes()).toBeUndefined();
  });
  it('sends only changed identity fields and never reassigns a national code', () => {
    editor.initialize('edit', buildPerson()); editor.value.update(value => ({ ...value, firstName: 'جدید', nationalCode: '1234567890' }));
    expect(editor.changes()).toEqual({ firstName: 'جدید' });
  });
});
