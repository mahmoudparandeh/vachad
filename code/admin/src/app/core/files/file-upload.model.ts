import type { FileResponseEnvelopeDto, FileResponseDto } from '../api/generated-contracts';

export type FileResponse = Pick<FileResponseEnvelopeDto, 'data'>;
export type FileTransfer = { kind: 'progress'; progress: number } | { kind: 'complete'; file: FileResponseDto };

