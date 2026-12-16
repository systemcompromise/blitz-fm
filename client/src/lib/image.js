// Perkecil foto di browser sebelum dikirim. Hasilnya JPEG tanpa data EXIF (termasuk lokasi).
const MAX_SIDE = 1280;

export async function compressImage(file, quality = 0.75) {
  const url = URL.createObjectURL(file);
  try {
    const image = new Image();
    image.src = url;
    await image.decode();
    const scale = Math.min(1, MAX_SIDE / Math.max(image.naturalWidth, image.naturalHeight));
    const canvas = document.createElement('canvas');
    canvas.width = Math.max(1, Math.round(image.naturalWidth * scale));
    canvas.height = Math.max(1, Math.round(image.naturalHeight * scale));
    const context = canvas.getContext('2d');
    context.fillStyle = '#fff';
    context.fillRect(0, 0, canvas.width, canvas.height);
    context.drawImage(image, 0, 0, canvas.width, canvas.height);
    const blob = await new Promise((resolve) => canvas.toBlob(resolve, 'image/jpeg', quality));
    if (!blob) throw new Error('toBlob');
    return blob;
  } catch {
    throw new Error('Foto tidak bisa dibaca. Gunakan file JPG atau PNG.');
  } finally {
    URL.revokeObjectURL(url);
  }
}
