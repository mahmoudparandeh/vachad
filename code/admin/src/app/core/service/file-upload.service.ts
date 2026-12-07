import { HttpClient, HttpEvent, HttpEventType } from '@angular/common/http';
import { inject, Injectable, WritableSignal } from '@angular/core';
import { filter, map, Observable, retry, Subscription, timeout, timer } from 'rxjs';
import { environment } from '../../../environments/environment';
import { FileResponse, FileUploadStatus } from '../model/file-response';

@Injectable({
  providedIn: 'root',
})
export class FileUploadService {
  httpClient = inject(HttpClient);
  baseUrl = environment.adminApiUrl + '/files';

  uploadFile(formData: FormData): Observable<HttpEvent<FileResponse>> {
    return this.httpClient.post<FileResponse>(`${this.baseUrl}/upload`, formData, {
      reportProgress: true,
      observe: 'events',
    });
  }

  download(link: string) {
    return this.httpClient
      .get(link, { responseType: 'blob' })
      .pipe(map((val: any) => URL.createObjectURL(val)));
  }

  eventsToUploadStatus(file: File, event: any) {
    let state = { isSuccess: false, inProgress: true, progress: 0, data: event?.body, file };
    if (event.type == HttpEventType.UploadProgress) {
      const progress = Math.round((event.loaded / (event.total || 1)) * 100);
      state = { ...state, progress };
    } else if (event.type == HttpEventType.Response) {
      state = { ...state, isSuccess: true, inProgress: false, progress: 100 };
    }
    return state;
  }

  uploadChunk(
    chunkFile: File,
    chunkFileName: string,
    chunkIndex: number,
  ): Observable<FileUploadStatus> {
    const formData = new FormData();
    formData.append('fileChunk', chunkFile);
    formData.append('fileName', chunkFileName);
    formData.append('chunkIndex', chunkIndex.toString());
    return this.httpClient
      .post<FileUploadStatus>(`${this.baseUrl}/uploadChunk`, formData, {
        reportProgress: true,
        observe: 'events',
      })
      .pipe(
        timeout(600_000),
        retry({
          count: 5,
          delay: (_, retryCount) => {
            const delay = 1000 * Math.pow(2, retryCount);
            return timer(delay);
          },
          resetOnSuccess: true,
        }),
        filter(
          (event: HttpEvent<FileUploadStatus>) =>
            event.type == HttpEventType.UploadProgress || event.type == HttpEventType.Response,
        ),
        map((event: HttpEvent<FileUploadStatus>) => this.eventsToUploadStatus(chunkFile, event)),
      );
  }

  uploadFileInChunks(
    file: File,
    uploadFiles: WritableSignal<FileUploadStatus[]>,
    isPublic = true,
  ): { cancel: () => void; completed: Promise<void> } {
    const chunkSize = 0.25 * 1024 * 1024;
    const chunkFileName = file.name;
    const totalChunks = Math.ceil(file.size / chunkSize);
    const chunkProgress = Array(totalChunks).fill(0);
    const chunkSubscriptions = new Map<number, Subscription>();
    let cancelled = false;

    let cancelPromiseResolve!: () => void;
    const cancelPromise = new Promise<void>((resolve) => {
      cancelPromiseResolve = resolve;
    });

    const uploadChunkPromises: Promise<void>[] = [];

    for (let i = 0; i < totalChunks; i++) {
      const start = i * chunkSize;
      const end = Math.min(start + chunkSize, file.size);
      const chunk = file.slice(start, end);
      const chunkFile = new File([chunk], file.name, { type: file.type });

      const uploadChunkPromise = Promise.race([
        new Promise<void>((resolve, reject) => {
          const sub = this.uploadChunk(chunkFile, chunkFileName, i).subscribe({
            next: (result) => {
              if (cancelled) {
                sub.unsubscribe();
                resolve();
                return;
              }
              chunkProgress[i] = result.progress;
              const overallProgress = Math.floor(
                chunkProgress.reduce((acc, val) => acc + val, 0) / totalChunks,
              );
              const response: FileUploadStatus = {
                data: undefined,
                file: result.file,
                progress: Math.floor(
                  chunkProgress.reduce((acc, val) => acc + val, 0) / totalChunks,
                ),
                isSuccess: overallProgress === 100,
                inProgress: overallProgress !== 100,
              };
              this.updateUploadFiles(uploadFiles, response);
            },
            error: (error) => {
              const customError = new Error(`Failed to upload chunk: ${error.message}`);
              reject(customError);
            },
            complete: () => resolve(),
          });
          chunkSubscriptions.set(i, sub);
        }),
        cancelPromise,
      ]);
      uploadChunkPromises.push(uploadChunkPromise);
    }

    const cancel = () => {
      if (!cancelled) {
        cancelled = true;
        chunkSubscriptions.forEach((sub) => sub.unsubscribe());
        chunkSubscriptions.clear();
        cancelPromiseResolve();
        console.log(`Upload cancelled for file: ${chunkFileName}`);
      }
    };

    // Start the upload process asynchronously (don’t await here)
    const completed = (async () => {
      await Promise.all(uploadChunkPromises);

      if (!cancelled) {
        await new Promise<void>((resolve, reject) => {
          this.completeUpload(chunkFileName, isPublic).subscribe({
            next: (data) => {
              this.updateUploadFiles(uploadFiles, {
                data,
                file,
                progress: 100,
                isSuccess: true,
                inProgress: false,
              });
            },
            error: (err) => reject(err),
            complete: () => resolve(),
          });
        });
      } else {
        console.log(`Upload aborted: ${chunkFileName}`);
      }
    })();

    return { cancel, completed };
  }

  private updateUploadFiles(
    uploadFiles: WritableSignal<FileUploadStatus[]>,
    result: FileUploadStatus,
  ) {
    uploadFiles.update((values: any[]) => {
      let index = values.findIndex((v) => v.file?.name == result.file?.name);
      if (index < 0) {
        values.push(result);
      } else {
        values[index] = result;
      }
      return values;
    });
  }

  completeUpload(fileName: string, isPublic = false): Observable<FileResponse> {
    return this.httpClient
      .post<FileResponse>(`${this.baseUrl}/uploadChunksCompleted`, { fileName, isPublic })
      .pipe(
        retry({
          count: 5,
          delay: (_, retryCount) => {
            const delay = 1000 * Math.pow(2, retryCount);
            return timer(delay);
          },
          resetOnSuccess: true,
        }),
      );
  }
}
