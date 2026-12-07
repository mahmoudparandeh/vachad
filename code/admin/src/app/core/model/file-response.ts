export interface FileResponse {
  data: {
    name: string;
    path: string;
    downloadUrl?: string;
    disk: string;
    mime: string;
    size: number;
    uploadedById: number;
    id: string;
    createdAt: string;
    updatedAt: string;
  };
}

export interface FileUploadStatus {
  isSuccess: boolean;
  inProgress: boolean;
  progress: number;
  data: FileResponse | undefined;
  file: File | null | undefined;
}
