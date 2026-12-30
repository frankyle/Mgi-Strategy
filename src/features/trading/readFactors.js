// Sends up to 3 charts (newest last) to /api/read-factors.
// Images are shrunk first so the request stays under Vercel's size limit.
const shrink = async (src) => {
  const blob = typeof src === "string" ? await (await fetch(src)).blob() : src;
  const bmp = await createImageBitmap(blob);
  const scale = Math.min(1, 1600 / Math.max(bmp.width, bmp.height));
  const canvas = document.createElement("canvas");
  canvas.width = Math.round(bmp.width * scale);
  canvas.height = Math.round(bmp.height * scale);
  canvas.getContext("2d").drawImage(bmp, 0, 0, canvas.width, canvas.height);
  return canvas.toDataURL("image/jpeg", 0.85).split(",")[1];
};

export async function readFactors({ images, pair, signal }) {
  const res = await fetch("/api/read-factors", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ pair, signal, images: await Promise.all(images.slice(-3).map(shrink)) }),
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok || !data.factors) throw new Error(data.error || "The charts could not be read.");
  return data.factors;
}
