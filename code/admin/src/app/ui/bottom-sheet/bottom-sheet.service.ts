import { Injectable, Injector, Type } from '@angular/core';
import { Overlay, OverlayConfig } from '@angular/cdk/overlay';
import { BottomSheetComponent } from './bottom-sheet/bottom-sheet.component';
import { BottomSheetRef } from './bootm-sheet-ref';
import { ComponentPortal } from '@angular/cdk/portal';
import { NZ_MODAL_DATA, NzModalRef } from 'ng-zorro-antd/modal';
import { BottomSheetConfig } from './bottom-sheet-config';

@Injectable({
  providedIn: 'root'
})
export class BottomSheetService {
  constructor(
    private readonly overlay: Overlay,
    private readonly injector: Injector,
  ) {}

  create<T, R = any>(
    component: Type<T>,
    config: BottomSheetConfig
  ): BottomSheetRef<T, R> {
    const overlayRef = this.overlay.create(this.getOverlayConfig());
    const ref = new BottomSheetRef<T, R>();
    const childInjector = Injector.create({
      providers: [
        { provide: NzModalRef, useValue: ref },
        { provide: BottomSheetRef, useValue: ref },
        { provide: NZ_MODAL_DATA, useValue: config.data ?? null }
      ],
      parent: this.injector
    });
    const portal = new ComponentPortal(BottomSheetComponent, null, childInjector);
    const containerRef = overlayRef.attach(portal);
    containerRef.instance.attach(component, config, childInjector);
    ref._setComponentInstance(containerRef.instance);
    containerRef.instance.setRef(ref);
    ref.afterClosed().subscribe(() => {
      overlayRef.dispose();
    });
    return ref;
  }

  private getOverlayConfig(): OverlayConfig {
    return new OverlayConfig({
      hasBackdrop: false, // handled manually in component
      scrollStrategy: this.overlay.scrollStrategies.block(),
      positionStrategy: this.overlay.position().global().centerHorizontally().bottom()
    });
  }
}
