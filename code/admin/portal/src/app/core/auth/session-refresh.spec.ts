import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { vi } from 'vitest';
import { Gateway } from '../api/gateway';
import { Session } from './session';
import { SessionRefresh } from './session-refresh';
import {
  buildAuthentication,
  buildEnvelope,
  buildMe,
  buildSelection,
  buildTokens,
} from '../testing/factories';
describe('Refresh rotation', () => {
  it('shares one rotation for simultaneous expired requests', async () => {
    let release!: (value: ReturnType<typeof buildEnvelope<ReturnType<typeof buildTokens>>>) => void;
    const rotation = new Promise<ReturnType<typeof buildEnvelope<ReturnType<typeof buildTokens>>>>(
      (resolve) => {
        release = resolve;
      },
    );
    const call = vi.fn((operation: string) =>
      operation === 'postApiV1AdminAuthRefresh'
        ? rotation
        : Promise.resolve(buildEnvelope(buildMe())),
    );
    TestBed.configureTestingModule({
      providers: [provideRouter([]), { provide: Gateway, useValue: { call } }],
    });
    TestBed.inject(Session).establish(buildAuthentication());
    const refresh = TestBed.inject(SessionRefresh);
    const first = refresh.refresh();
    const second = refresh.refresh();
    expect(first).toBe(second);
    release(buildEnvelope(buildTokens({ accessToken: 'rotated' })));
    expect(await first).toBe(true);
    expect(
      call.mock.calls.filter(([operation]) => operation === 'postApiV1AdminAuthRefresh'),
    ).toHaveLength(1);
    expect(TestBed.inject(Session).accessToken()).toBe('rotated');
  });
  it('does not restore a session logged out during rotation', async () => {
    let release!: (value: ReturnType<typeof buildEnvelope<ReturnType<typeof buildTokens>>>) => void;
    const rotation = new Promise<ReturnType<typeof buildEnvelope<ReturnType<typeof buildTokens>>>>(
      (resolve) => {
        release = resolve;
      },
    );
    TestBed.configureTestingModule({
      providers: [
        provideRouter([]),
        { provide: Gateway, useValue: { call: vi.fn(() => rotation) } },
      ],
    });
    const session = TestBed.inject(Session);
    session.establish(buildAuthentication());
    const pending = TestBed.inject(SessionRefresh).refresh();
    session.clear();
    release(buildEnvelope(buildTokens()));
    expect(await pending).toBe(false);
    expect(session.authenticated()).toBe(false);
  });
  it('requires role selection when refresh returns a limited challenge', async () => {
    TestBed.configureTestingModule({
      providers: [
        provideRouter([{ path: 'auth/roles', children: [] }]),
        {
          provide: Gateway,
          useValue: { call: vi.fn().mockResolvedValue(buildEnvelope(buildSelection())) },
        },
      ],
    });
    const session = TestBed.inject(Session);
    session.establish(buildAuthentication());
    expect(await TestBed.inject(SessionRefresh).refresh()).toBe(false);
    expect(session.authenticated()).toBe(false);
    expect(session.selection()?.roles).toHaveLength(1);
  });
});
