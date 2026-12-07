import { MediaMatcher } from '@angular/cdk/layout';
import { inject, Injectable } from '@angular/core';
import { debounceTime, fromEvent, map, startWith, throttleTime } from 'rxjs';

@Injectable({ providedIn: 'root' })
export class DeviceService {
  private media = inject(MediaMatcher);

  // Define breakpoints
  private PhoneObject = { width: 768, mediaQuery: '(max-width: 768px)' };
  private TabletObject = {
    minWidth: 768,
    maxWidth: 1024,
    mediaQuery: '(min-width: 768px) and (max-width: 1024px)',
  };

  mdq = this.media.matchMedia(this.PhoneObject.mediaQuery);
  isInitiallyMobile = window.innerWidth < this.PhoneObject.width;

  constructor() {}

  isMobile() {
    return fromEvent(window, 'resize').pipe(
      startWith(window),
      map(() => window.innerWidth < this.PhoneObject.width),
      throttleTime(100),
      debounceTime(100),
    );
  }

  isTablet() {
    return fromEvent(window, 'resize').pipe(
      startWith(window),
      map(() => {
        const width = window.innerWidth;
        return width >= this.TabletObject.minWidth && width <= this.TabletObject.maxWidth;
      }),
      throttleTime(100),
      debounceTime(100),
    );
  }
}
