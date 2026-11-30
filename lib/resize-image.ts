/**
 * Shrinks a picture in the browser before upload so it fits in Redis
 * (longest side capped, re-encoded as JPEG at the highest quality that fits).
 * Browser-only: uses createImageBitmap and canvas.
 */
export async function resizeImage(file: File, { maxSide = 1600, maxLength = 700_000 } = {}): Promise<string> {
  const bitmap = await createImageBitmap(file);
  const scale = Math.min(1, maxSide / Math.max(bitmap.width, bitmap.height));
  const canvas = document.createElement('canvas');
  canvas.width = Math.round(bitmap.width * scale);
  canvas.height = Math.round(bitmap.height * scale);
  const ctx = canvas.getContext('2d');
  if (!ctx) throw new Error('canvas');
  ctx.fillStyle = '#ffffff'; // transparent PNGs become white instead of black
  ctx.fillRect(0, 0, canvas.width, canvas.height);
  ctx.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
  for (const quality of [0.88, 0.8, 0.7, 0.6, 0.5]) {
    const url = canvas.toDataURL('image/jpeg', quality);
    if (url.length <= maxLength) return url;
  }
  throw new Error('too-large');
}

export const ACCEPTED_IMAGE = /^image\/(jpeg|png|webp)$/;
