import { TestBed } from '@angular/core/testing';
import { NzMessageService } from 'ng-zorro-antd/message';
import { Subject } from 'rxjs';
import { SessionService } from '../../../core/service/session.service';
import { originalDrawerSave } from './original-drawer-save';

function setupSave(allowed = true) {
  const cancelled = new Subject<void>();
  const message = { error: vi.fn() };
  const session = { hasPermission: vi.fn(() => allowed), requestsCancelled$: cancelled.asObservable() };
  TestBed.configureTestingModule({ providers: [{ provide: SessionService, useValue: session }, { provide: NzMessageService, useValue: message }] });
  return { save: TestBed.runInInjectionContext(originalDrawerSave), cancelled, message };
}

describe('ذخیره در کشوی اصلی', () => {
  it('تا پایان درخواست، ارسال تکراری را می‌بندد', () => {
    const { save } = setupSave();
    const response = new Subject<void>(); const request = vi.fn(() => response); const success = vi.fn();
    save.run(request, 'units.create', success); save.run(request, 'units.create', success);
    expect(save.saving()).toBe(true); expect(request).toHaveBeenCalledOnce();
    response.next(); response.complete();
    expect(success).toHaveBeenCalledOnce(); expect(save.saving()).toBe(false);
  });
  it('بدون مجوز نقش فعال درخواست ارسال نمی‌کند', () => {
    const { save } = setupSave(false); const request = vi.fn(() => new Subject<void>());
    save.run(request, 'units.create', vi.fn());
    expect(request).not.toHaveBeenCalled(); expect(save.saving()).toBe(false);
  });
  it('در تغییر نشست درخواست را لغو می‌کند و کشوی جدید را نمی‌بندد', () => {
    const { save, cancelled } = setupSave(); const response = new Subject<void>(); const success = vi.fn();
    save.run(() => response, 'units.update', success); cancelled.next(); response.next();
    expect(success).not.toHaveBeenCalled(); expect(save.saving()).toBe(false);
  });
  it('پس از خطا حالت ذخیره را آزاد و پیام امن نمایش می‌دهد', () => {
    const { save, message } = setupSave(); const response = new Subject<void>(); const success = vi.fn();
    save.run(() => response, 'roles.update', success); response.error(new Error('raw server diagnostics'));
    expect(success).not.toHaveBeenCalled(); expect(save.saving()).toBe(false);
    expect(message.error).toHaveBeenCalledOnce(); expect(message.error).not.toHaveBeenCalledWith('raw server diagnostics');
  });
});
