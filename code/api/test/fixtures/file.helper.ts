/**
 * Deterministic binary fixtures for upload tests.
 *
 * `file-type` only needs the leading magic bytes; padding keeps the buffer
 * realistic enough that the detector does not hit an end-of-stream error.
 */
const PNG_SIGNATURE = [0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a];

export const PNG_BUFFER = Buffer.concat([Buffer.from(PNG_SIGNATURE), Buffer.alloc(64)]);

export const TEXT_BUFFER = Buffer.from('this is plain text, not an image');

export function createPngBuffer(sizeInBytes: number): Buffer {
  return Buffer.concat([
    Buffer.from(PNG_SIGNATURE),
    Buffer.alloc(Math.max(sizeInBytes - PNG_SIGNATURE.length, 0)),
  ]);
}
