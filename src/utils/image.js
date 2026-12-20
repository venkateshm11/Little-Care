/**
 * Compresses an optional meal photo client-side into a small base64 data URL
 * (max ~100 KB) so private meal photos work on the Firebase Spark free plan
 * without exposing public URLs. Larger photos are cleanly rejected.
 */
export async function compressImageToDataUrl(file, maxWidth = 640, quality = 0.68) {
  if (!file || !file.type.startsWith('image/')) {
    throw new Error('Please choose a valid image file (JPEG, PNG, or WebP).');
  }

  const dataUrl = await new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(reader.result);
    reader.onerror = () => reject(new Error('Could not read the selected image.'));
    reader.readAsDataURL(file);
  });

  const img = await new Promise((resolve, reject) => {
    const image = new Image();
    image.onload = () => resolve(image);
    image.onerror = () => reject(new Error('Could not decode the selected image.'));
    image.src = dataUrl;
  });

  const scale = Math.min(1, maxWidth / img.width);
  const width = Math.max(1, Math.round(img.width * scale));
  const height = Math.max(1, Math.round(img.height * scale));

  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d');
  ctx.drawImage(img, 0, 0, width, height);

  let out = canvas.toDataURL('image/webp', quality);
  if (!out.startsWith('data:image/webp')) {
    out = canvas.toDataURL('image/jpeg', quality);
  }

  // Keep well under Firestore rule's 150,000-byte limit and document 1MB limit
  if (out.length > 140000) {
    out = canvas.toDataURL('image/jpeg', 0.45);
  }
  if (out.length > 145000) {
    throw new Error('This photo is still too large after compression. Try a smaller photo.');
  }

  return out;
}
