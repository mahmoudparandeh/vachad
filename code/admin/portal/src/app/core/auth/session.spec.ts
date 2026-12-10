import { TestBed } from '@angular/core/testing';
import { Session } from './session';
import { buildAuthentication, buildRole, buildSelection } from '../testing/factories';
describe('Session authorization', () => {
  it('requires explicit role selection even for one available role', () => {
    const session = TestBed.inject(Session);
    session.choose(buildSelection());
    expect(session.authenticated()).toBe(false);
    expect(session.accessToken()).toBeUndefined();
  });
  it('does not give super-admin a client-side permission bypass', () => {
    const session = TestBed.inject(Session);
    session.establish(buildAuthentication());
    expect(session.can('companies.read')).toBe(true);
    expect(session.can('users.delete')).toBe(false);
  });
  it('replaces permissions when switching the active role', () => {
    const session = TestBed.inject(Session);
    session.establish(buildAuthentication());
    session.establish(
      buildAuthentication({
        activeRole: buildRole({ slug: 'limited' }),
        permissions: ['users.read'],
      }),
    );
    expect(session.can('companies.read')).toBe(false);
    expect(session.can('users.read')).toBe(true);
  });
  it('clears credentials and grants on logout', () => {
    const session = TestBed.inject(Session);
    session.establish(buildAuthentication());
    session.clear();
    expect(session.authenticated()).toBe(false);
    expect(session.refreshToken()).toBeUndefined();
    expect(session.can('companies.read')).toBe(false);
  });
});
