import { animate, style, transition, trigger } from '@angular/animations';
import {
  AfterViewInit,
  ChangeDetectorRef,
  Component,
  ElementRef,
  HostListener,
  Injector,
  signal,
  Type,
  ViewChild,
  ViewContainerRef,
} from '@angular/core';
import { IconComponent } from '../../icon/icon.component';
import { BottomSheetRef } from '../bootm-sheet-ref';
import { BottomSheetConfig } from '../bottom-sheet-config';

@Component({
  selector: 'app-bottom-sheet',
  standalone: true,
  imports: [IconComponent],
  animations: [
    trigger('sheetAnimation', [
      transition('void => open', [
        style({ transform: 'translateY(100%)' }),
        animate('300ms cubic-bezier(0.33, 1, 0.68, 1)', style({ transform: 'translateY(0)' })),
      ]),
      transition('open => close', [
        animate('250ms cubic-bezier(0.32, 0, 0.67, 0)', style({ transform: 'translateY(100%)' })),
      ]),
    ]),
    trigger('backdropAnimation', [
      transition('void => enter', [
        style({ opacity: 0 }),
        animate('300ms ease-out', style({ opacity: 1 })),
      ]),
      transition('enter => leave', [animate('250ms ease-in', style({ opacity: 0 }))]),
    ]),
  ],
  templateUrl: './bottom-sheet.component.html',
  styleUrl: './bottom-sheet.component.less',
})
export class BottomSheetComponent implements AfterViewInit {
  @ViewChild('contentHost', { read: ViewContainerRef, static: true })
  contentHost!: ViewContainerRef;

  @ViewChild('contentWrapper', { read: ElementRef, static: false })
  contentWrapperRef!: ElementRef<HTMLElement>;

  contentInstance: any;
  height = signal(0);
  backdropOpacity = 0;
  isDragging = false;
  isClosing = false;
  title?: string;
  animationState: 'open' | 'close' = 'open';

  private startY = 0;
  private startHeight = 0;
  private bottomSheetRef?: BottomSheetRef;
  private readonly MIN_HEIGHT = 150;

  constructor(private readonly cdr: ChangeDetectorRef) {}

  ngAfterViewInit(): void {
    this.setHeight();
  }

  attach<T>(component: Type<T>, config: BottomSheetConfig, injector: Injector) {
    this.title = config.title ?? '';

    // Create content component
    const componentRef = this.contentHost.createComponent(component, { injector });
    this.contentInstance = componentRef.instance;

    // Wait for view to update, then set height
    this.setHeight();
  }

  close(result?: any): void {
    if (this.isClosing) return;
    this.isClosing = true;
    this.animationState = 'close';
    this.cdr.detectChanges();

    // Wait for animation duration before actual close
    setTimeout(() => {
      this.bottomSheetRef?.close(result);
    }, 250); // animation duration in ms (match your leave animation)
  }

  startDrag(event: MouseEvent | TouchEvent): void {
    if (this.isClosing) return;

    this.startY = event instanceof MouseEvent ? event.clientY : event.touches[0].clientY;
    this.startHeight = this.height();
    this.isDragging = true;

    if (event.cancelable) event.preventDefault();
  }

  @HostListener('document:mousemove', ['$event'])
  @HostListener('document:touchmove', ['$event'])
  onDrag(event: MouseEvent | TouchEvent): void {
    if (!this.isDragging || this.isClosing) return;

    const y = event instanceof MouseEvent ? event.clientY : event.touches[0].clientY;
    const deltaY = y - this.startY;
    const newHeight = this.startHeight - deltaY;

    // Apply boundaries
    const maxHeight = window.innerHeight * 0.95;
    this.height.set(Math.max(this.MIN_HEIGHT, Math.min(maxHeight, newHeight)));
    // Update backdrop opacity proportional to height
    this.backdropOpacity = Math.min(1, this.height() / maxHeight);

    this.cdr.detectChanges();
  }

  @HostListener('document:mouseup')
  @HostListener('document:touchend')
  endDrag(): void {
    if (!this.isDragging || this.isClosing) return;

    this.isDragging = false;

    // Close if dragged too small
    if (this.height() < this.MIN_HEIGHT + 50) {
      this.close();
    }
    // Otherwise keep height as is (no snap)
  }

  setHeight(): void {
    setTimeout(() => {
      if (!this.contentWrapperRef) return;

      const contentHeight = this.contentWrapperRef.nativeElement.offsetHeight + 100;

      const maxHeight = window.innerHeight * 0.95;

      this.height.set(Math.min(contentHeight, maxHeight));
      this.backdropOpacity = 1;
      this.cdr.detectChanges();
    }, 0);
  }

  setRef(bottomSheetRef: BottomSheetRef): void {
    this.bottomSheetRef = bottomSheetRef;
  }
}
