"use client";
import type { ScanFeatures } from "./types";

function load(file: File | Blob): Promise<HTMLImageElement> {
  return new Promise((res, rej) => {
    const img = new Image();
    img.onload = () => res(img);
    img.onerror = () => rej(new Error("Could not read this image"));
    img.src = URL.createObjectURL(file);
  });
}

/** Compress for upload/low bandwidth, and compute colour/quality features on-device. */
export async function prepareImage(file: File, lowBandwidth = false): Promise<{ dataUrl: string; features: ScanFeatures }> {
  if (!/^image\/(jpeg|png|webp|heic|heif)$/.test(file.type) && file.type !== "") throw new Error("Please choose a JPEG, PNG or WebP image");
  if (file.size > 15 * 1024 * 1024) throw new Error("Image is larger than 15 MB");
  const img = await load(file);
  const W = img.naturalWidth, H = img.naturalHeight;

  // compressed copy for upload
  const max = lowBandwidth ? 480 : 720;
  const s = Math.min(1, max / Math.max(W, H));
  const c = document.createElement("canvas");
  c.width = Math.round(W * s);
  c.height = Math.round(H * s);
  const ctx = c.getContext("2d")!;
  ctx.drawImage(img, 0, 0, c.width, c.height);
  const dataUrl = c.toDataURL("image/jpeg", lowBandwidth ? 0.6 : 0.75);

  // analysis copy (fixed size)
  const A = 256;
  const a = document.createElement("canvas");
  const as = Math.min(1, A / Math.max(W, H));
  a.width = Math.max(1, Math.round(W * as));
  a.height = Math.max(1, Math.round(H * as));
  const actx = a.getContext("2d", { willReadFrequently: true })!;
  actx.drawImage(img, 0, 0, a.width, a.height);
  const { data } = actx.getImageData(0, 0, a.width, a.height);
  const n = a.width * a.height;
  const gray = new Float32Array(n);
  let green = 0, yellow = 0, brown = 0, dark = 0, lum = 0;
  for (let i = 0; i < n; i++) {
    const r = data[i * 4] / 255, g = data[i * 4 + 1] / 255, b = data[i * 4 + 2] / 255;
    const mx = Math.max(r, g, b), mn = Math.min(r, g, b), d = mx - mn;
    let h = 0;
    if (d > 0) h = mx === r ? 60 * (((g - b) / d) % 6) : mx === g ? 60 * ((b - r) / d + 2) : 60 * ((r - g) / d + 4);
    if (h < 0) h += 360;
    const sat = mx === 0 ? 0 : d / mx, v = mx;
    const y = 0.299 * r + 0.587 * g + 0.114 * b;
    gray[i] = y * 255;
    lum += y * 255;
    if (h >= 65 && h <= 170 && sat > 0.18 && v > 0.15) green++;
    else if (h >= 38 && h < 65 && sat > 0.3 && v > 0.35) yellow++;
    else if (h >= 8 && h < 38 && sat > 0.25 && v > 0.12 && v < 0.7) brown++;
    else if (v < 0.16 && v > 0.03) dark++;
  }
  // Laplacian variance as a sharpness/blur measure
  let sum = 0, sum2 = 0, cnt = 0;
  for (let yy = 1; yy < a.height - 1; yy++) for (let xx = 1; xx < a.width - 1; xx++) {
    const i = yy * a.width + xx;
    const l = gray[i - 1] + gray[i + 1] + gray[i - a.width] + gray[i + a.width] - 4 * gray[i];
    sum += l; sum2 += l * l; cnt++;
  }
  const mean = sum / Math.max(1, cnt);
  const plant = green + yellow + brown;
  const features: ScanFeatures = {
    width: W,
    height: H,
    brightness: Math.round(lum / n),
    sharpness: Math.round(sum2 / Math.max(1, cnt) - mean * mean),
    greenRatio: +(green / Math.max(1, plant)).toFixed(3),
    yellowRatio: +(yellow / Math.max(1, plant)).toFixed(3),
    brownRatio: +(brown / Math.max(1, plant)).toFixed(3),
    darkSpotRatio: +(Math.min(dark, plant * 0.5) / Math.max(1, plant)).toFixed(3),
    plantCoverage: +(plant / n).toFixed(3),
  };
  URL.revokeObjectURL(img.src);
  return { dataUrl, features };
}

/* ---------- tiny IndexedDB queue for offline scans ---------- */
const DBN = "agrisentinel", STORE = "scan-queue";
function idb(): Promise<IDBDatabase> {
  return new Promise((res, rej) => {
    const r = indexedDB.open(DBN, 1);
    r.onupgradeneeded = () => r.result.createObjectStore(STORE, { keyPath: "qid", autoIncrement: true });
    r.onsuccess = () => res(r.result);
    r.onerror = () => rej(r.error);
  });
}
export async function queueScan(item: Record<string, unknown>) {
  const d = await idb();
  await new Promise((res, rej) => { const tx = d.transaction(STORE, "readwrite"); tx.objectStore(STORE).add({ ...item, queuedAt: Date.now() }); tx.oncomplete = res; tx.onerror = () => rej(tx.error); });
}
export async function listQueue(): Promise<(Record<string, unknown> & { qid: number })[]> {
  const d = await idb();
  return new Promise((res, rej) => { const r = d.transaction(STORE).objectStore(STORE).getAll(); r.onsuccess = () => res(r.result); r.onerror = () => rej(r.error); });
}
export async function removeQueued(qid: number) {
  const d = await idb();
  await new Promise((res) => { const tx = d.transaction(STORE, "readwrite"); tx.objectStore(STORE).delete(qid); tx.oncomplete = res; });
}
