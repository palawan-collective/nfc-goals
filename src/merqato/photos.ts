export const PHOTO_TYPES = "image/jpeg,image/png,image/webp";

function openPhoto(file: File): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const image = new Image();
    image.onload = () => resolve(image);
    image.onerror = () => reject(new Error("This photo could not be opened. Choose a JPEG, PNG or WebP photo."));
    image.src = URL.createObjectURL(file);
  });
}

/** Makes a photo small enough to open fast on a slow connection. A logo stays a PNG, so it keeps its transparent background. */
export async function shrinkPhoto(file: File, longestSide: number, logo: boolean): Promise<Blob> {
  const image = await openPhoto(file);
  const scale = Math.min(1, longestSide / Math.max(image.naturalWidth, image.naturalHeight));
  const canvas = document.createElement("canvas");
  canvas.width = Math.max(1, Math.round(image.naturalWidth * scale));
  canvas.height = Math.max(1, Math.round(image.naturalHeight * scale));
  const context = canvas.getContext("2d")!;
  if (!logo) {
    context.fillStyle = "#ffffff";
    context.fillRect(0, 0, canvas.width, canvas.height);
  }
  context.drawImage(image, 0, 0, canvas.width, canvas.height);
  URL.revokeObjectURL(image.src);
  return new Promise((resolve, reject) => canvas.toBlob((photo) => photo ? resolve(photo) : reject(new Error("This photo could not be prepared.")), logo ? "image/png" : "image/jpeg", .82));
}

export function asDataUrl(photo: Blob): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result));
    reader.onerror = () => reject(new Error("This photo could not be read."));
    reader.readAsDataURL(photo);
  });
}
