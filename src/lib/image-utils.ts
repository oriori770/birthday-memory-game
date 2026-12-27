/**
 * דחיסת תמונה בצד הלקוח לפני העלאה:
 * רוחב מקסימלי ~1024px, פורמט JPEG באיכות ~0.75 (PLAN.md §7).
 */
export async function compressImageToJpeg(
  file: File,
  maxWidth = 1024,
  quality = 0.75
): Promise<{ blob: Blob; previewUrl: string }> {
  const objectUrl = URL.createObjectURL(file);

  try {
    const img = await new Promise<HTMLImageElement>((resolve, reject) => {
      const image = new Image();
      image.onload = () => resolve(image);
      image.onerror = () => reject(new Error("לא ניתן לטעון את התמונה"));
      image.src = objectUrl;
    });

    const scale = img.width > maxWidth ? maxWidth / img.width : 1;
    const width = Math.max(1, Math.round(img.width * scale));
    const height = Math.max(1, Math.round(img.height * scale));

    const canvas = document.createElement("canvas");
    canvas.width = width;
    canvas.height = height;

    const ctx = canvas.getContext("2d");
    if (!ctx) {
      throw new Error("לא ניתן לעבד תמונה במכשיר זה");
    }

    ctx.drawImage(img, 0, 0, width, height);

    const blob = await new Promise<Blob>((resolve, reject) => {
      canvas.toBlob(
        (result) => {
          if (result) resolve(result);
          else reject(new Error("שגיאה בדחיסת התמונה"));
        },
        "image/jpeg",
        quality
      );
    });

    const previewUrl = canvas.toDataURL("image/jpeg", 0.65);
    return { blob, previewUrl };
  } finally {
    URL.revokeObjectURL(objectUrl);
  }
}
