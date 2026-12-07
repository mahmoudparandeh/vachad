import { HttpClient, HttpHeaders } from '@angular/common/http';
import { inject, Pipe, PipeTransform } from '@angular/core';
import { catchError, map, Observable, of } from 'rxjs';
import { SessionService } from '../service/session.service';

@Pipe({
  name: 'bearer',
})
export class BearerPipe implements PipeTransform {
  httpClient = inject(HttpClient);
  sessionService = inject(SessionService);

  transform(url: string): Observable<string | null> {
    const token = this.sessionService.getToken();
    if (!token) {
      return of(null);
    }

    const headers = new HttpHeaders({ authorization: token });
    return this.httpClient
      .get(url, { responseType: 'blob', headers })
      .pipe(
        map((blob) => URL.createObjectURL(blob)),
        catchError(() => of(null)),
      );
  }
}
