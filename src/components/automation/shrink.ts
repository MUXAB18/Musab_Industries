// Turns any chosen picture into a JPEG small enough to upload. Instagram accepts only JPEG.
const MAX_EDGE = 2048;
const MAX_BYTES = 3_800_000;

export async function toJpeg(file: File): Promise<File> {
  const bitmap = await createImageBitmap(file).catch(() => { throw new Error(`${file.name} is not a picture this browser can read. Use JPEG, PNG or WebP.`); });
  const scale = Math.min(1, MAX_EDGE / Math.max(bitmap.width, bitmap.height));
  const canvas = document.createElement("canvas");
  canvas.width = Math.max(1, Math.round(bitmap.width * scale));
  canvas.height = Math.max(1, Math.round(bitmap.height * scale));
  const g = canvas.getContext("2d")!;
  g.fillStyle = "#fff"; // see-through areas would otherwise turn black
  g.fillRect(0, 0, canvas.width, canvas.height);
  g.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
  bitmap.close();
  for (const quality of [0.9, 0.8, 0.7, 0.55]) {
    const blob = await new Promise<Blob | null>((r) => canvas.toBlob(r, "image/jpeg", quality));
    if (blob && blob.size <= MAX_BYTES) return new File([blob], `${file.name.replace(/\.\w+$/, "")}.jpg`, { type: "image/jpeg" });
  }
  throw new Error(`${file.name} is still too large after shrinking.`);
}

export type Uploaded = { id: number; url: string; name: string; width: number; height: number; business: string };

export async function upload(file: File, business: string): Promise<Uploaded> {
  const body = new FormData();
  body.set("file", await toJpeg(file));
  body.set("business", business);
  const res = await fetch("/api/automation/media", { method: "POST", body });
  const json = await res.json().catch(() => null);
  if (!res.ok || !json?.ok) throw new Error(json?.error ?? "The upload did not finish. Try again.");
  return json.media;
}
