import { Observable } from 'rxjs';

export interface DeletableService {
  delete(id: string | number): Observable<void>;
}
