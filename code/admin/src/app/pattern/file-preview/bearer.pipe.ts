import { inject, Pipe, PipeTransform } from '@angular/core';
import { catchError, map, Observable, of } from 'rxjs';
import { SessionService } from '../../core/service/session.service';
import { FilesApiService } from '../../core/files/files-api.service';

@Pipe({
  name: 'bearer',
})
export class BearerPipe implements PipeTransform {
  private readonly files = inject(FilesApiService);
  sessionService = inject(SessionService);

  transform(url: string): Observable<string | null> {
    const token = this.sessionService.getToken();
    if (!token) {
      return of(null);
    }

    const match = /\/files\/(public|private)\/([^/?#]+)(?:[?#].*)?$/.exec(url);
    if (!match) return of(url);
    const id = decodeURIComponent(match[2]);
    return (match[1] === 'private' ? this.files.privateFile(id) : this.files.publicFile(id))
      .pipe(
        map((blob) => URL.createObjectURL(blob)),
        catchError(() => of(null)),
      );
  }
}
