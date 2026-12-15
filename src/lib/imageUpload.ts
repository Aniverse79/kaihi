"use client";

const MAX_DIM = 720;
const MAX_DATA_URL_LENGTH = 620_000;

export async function compressCoverImage(file: File): Promise<string> {
  if (!file.type.startsWith("image/")) {
    throw new Error("INVALID_IMAGE");
  }

  const bitmapUrl = URL.createObjectURL(file);
  try {
    const img = await new Promise<HTMLImageElement>((resolve, reject) => {
      const el = new Image();
      el.onload = () => resolve(el);
      el.onerror = () => reject(new Error("IMAGE_LOAD_FAILED"));
      el.src = bitmapUrl;
    });

    let width = img.naturalWidth || img.width;
    let height = img.naturalHeight || img.height;

    if (width > MAX_DIM || height > MAX_DIM) {
      const scale = Math.min(MAX_DIM / width, MAX_DIM / height);
      width = Math.max(1, Math.round(width * scale));
      height = Math.max(1, Math.round(height * scale));
    }

    const canvas = document.createElement("canvas");
    canvas.width = width;
    canvas.height = height;
    const ctx = canvas.getContext("2d");
    if (!ctx) {
      throw new Error("CANVAS_UNSUPPORTED");
    }

    // Fill warm white backdrop in case a transparent PNG is converted to JPEG
    ctx.fillStyle = "#ffffff";
    ctx.fillRect(0, 0, width, height);
    ctx.drawImage(img, 0, 0, width, height);

    // Prefer WebP when supported, fallback to JPEG
    const tryEncode = (mime: string, quality: number) =>
      canvas.toDataURL(mime, quality);

    let dataUrl = tryEncode("image/webp", 0.84);
    if (!dataUrl.startsWith("data:image/webp")) {
      dataUrl = tryEncode("image/jpeg", 0.84);
    }

    const mime = dataUrl.startsWith("data:image/webp")
      ? "image/webp"
      : "image/jpeg";

    for (const q of [0.72, 0.58, 0.45]) {
      if (dataUrl.length <= MAX_DATA_URL_LENGTH) break;
      dataUrl = tryEncode(mime, q);
    }

    if (dataUrl.length > MAX_DATA_URL_LENGTH) {
      throw new Error("IMAGE_TOO_LARGE");
    }

    return dataUrl;
  } finally {
    URL.revokeObjectURL(bitmapUrl);
  }
}
