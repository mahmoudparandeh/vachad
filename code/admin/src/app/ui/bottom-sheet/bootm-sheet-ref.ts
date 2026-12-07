import { Observable, Subject } from 'rxjs';

export class BottomSheetRef<T = any, R = any> {
  private readonly afterClosed$ = new Subject<R | undefined>();
  private _componentInstance?: { close: (result: any) => void };

  close(result?: R): void {
    this.afterClosed$.next(result);
    this.afterClosed$.complete();
  }

  afterClosed(): Observable<R | undefined> {
    return this.afterClosed$.asObservable();
  }

  _setComponentInstance(instance: { close: () => void }) {
    this._componentInstance = instance;
  }

  dismiss(result?: any): void {
    this._componentInstance?.close(result); // Let the component handle the animation
  }
}
