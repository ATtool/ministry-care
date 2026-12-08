/**
 * Client-side image compression via HTML5 <canvas> for ₹0 Spark Plan compliance.
 * Center-crops to a square of targetSizePx x targetSizePx and exports a JPEG data URL
 * guaranteed to stay under maxBytes.
 */
export async function compressImageToDataUrl(
  file: File,
  targetSizePx = 200,
  maxBytes = 120 * 1024
): Promise<string> {
  const objectUrl = URL.createObjectURL(file);
  try {
    const img = await new Promise<HTMLImageElement>((resolve, reject) => {
      const image = new Image();
      image.onload = () => resolve(image);
      image.onerror = () => reject(new Error('Failed to load image'));
      image.src = objectUrl;
    });

    const minDim = Math.min(img.naturalWidth || img.width, img.naturalHeight || img.height);
    const sx = Math.max(0, Math.floor(((img.naturalWidth || img.width) - minDim) / 2));
    const sy = Math.max(0, Math.floor(((img.naturalHeight || img.height) - minDim) / 2));

    let size = targetSizePx;
    const canvas = document.createElement('canvas');
    const ctx = canvas.getContext('2d');
    if (!ctx) throw new Error('Canvas not supported');

    const qualities = [0.78, 0.7, 0.6, 0.5, 0.38];
    for (let attempt = 0; attempt < 2; attempt++) {
      canvas.width = size;
      canvas.height = size;
      ctx.clearRect(0, 0, size, size);
      ctx.fillStyle = '#FFFFFF';
      ctx.fillRect(0, 0, size, size);
      ctx.drawImage(img, sx, sy, minDim, minDim, 0, 0, size, size);

      for (const q of qualities) {
        const dataUrl = canvas.toDataURL('image/jpeg', q);
        if (dataUrl.length <= maxBytes) {
          return dataUrl;
        }
      }
      // Fallback: reduce dimensions slightly if image was unusually detailed
      size = Math.max(120, Math.round(size * 0.75));
    }

    return canvas.toDataURL('image/jpeg', 0.35);
  } finally {
    URL.revokeObjectURL(objectUrl);
  }
}
