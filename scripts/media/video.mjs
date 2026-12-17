import { writeFileSync } from "node:fs";
import { launch, sleep } from "./cdp.mjs";
const OUT = new URL("../../public/media", import.meta.url).pathname;
const c = await launch(9334);
await c.send("Page.enable");
await c.send("Emulation.setDeviceMetricsOverride", { width: 1280, height: 720, deviceScaleFactor: 1, mobile: false });
await c.nav("http://localhost:3100/offline", 3000);
const program = String.raw`(async () => {
  const W = 1280, H = 720, FPS = 30;
  const serif = getComputedStyle(document.documentElement).getPropertyValue('--font-instrument').trim() || 'Georgia';
  const sans = getComputedStyle(document.body).fontFamily || 'system-ui';
  const SCENES = [
    ['overview',  'One health score per zone, fused from every signal', [430, 180, 1700, 900]],
    ['satellite', 'Satellite indices show where to look, not a diagnosis', [430, 300, 2160, 1350]],
    ['sensors',   'Soil sensors stream moisture, pH and EC in real time', [430, 300, 2160, 1350]],
    ['health',    'Explainable alerts: the signals, what is missing, how to verify', [430, 180, 2160, 1350]],
    ['scanner',   'Leaf scans describe visible symptoms, honestly', [430, 150, 2160, 1350]],
    ['weather',   'Forecasts become heat, fungal-risk and irrigation guidance', [430, 180, 2160, 1350]],
    ['irrigation','Water only the zones that need it', [430, 180, 2160, 1350]],
    ['assistant', 'Ask questions in six Indian languages', [430, 420, 1650, 1300]],
    ['expert',    'Experts verify AI findings before they are trusted', [430, 150, 2160, 1350]],
  ];
  const load = (n) => new Promise((r, j) => { const i = new Image(); i.onload = () => r(i); i.onerror = j; i.src = '/media/' + n + '.jpg?v=' + Date.now(); });
  const imgs = await Promise.all(SCENES.map(s => load(s[0])));
  document.body.innerHTML = ''; document.body.style.margin = '0';
  const cv = document.createElement('canvas'); cv.width = W; cv.height = H; document.body.appendChild(cv);
  const g = cv.getContext('2d');
  const INTRO = 3, SCENE = 4, OUTRO = 3.5, FADE = 0.6;
  const TOTAL = INTRO + SCENES.length * SCENE + OUTRO;
  const ease = (x) => x < 0 ? 0 : x > 1 ? 1 : x * x * (3 - 2 * x);
  const bg = () => { const gr = g.createLinearGradient(0, 0, W, H); gr.addColorStop(0, '#0b2a1c'); gr.addColorStop(1, '#14432c'); g.fillStyle = gr; g.fillRect(0, 0, W, H);
    g.globalAlpha = 0.07; g.strokeStyle = '#a3e635'; for (let x = 0; x < W; x += 40) { g.beginPath(); g.moveTo(x, 0); g.lineTo(x, H); g.stroke(); } for (let y = 0; y < H; y += 40) { g.beginPath(); g.moveTo(0, y); g.lineTo(W, y); g.stroke(); } g.globalAlpha = 1; };
  const rr = (x, y, w, h, r) => { g.beginPath(); g.roundRect(x, y, w, h, r); };
  const title = (t, a) => {
    g.globalAlpha = a; g.fillStyle = '#a3e635'; g.font = '500 20px ' + sans; g.textAlign = 'center';
    g.fillText('AGRISENTINEL AI', W / 2, H / 2 - 70);
    g.fillStyle = '#f5f1e6'; g.font = '84px ' + serif; g.fillText(t, W / 2, H / 2 + 20);
    g.fillStyle = 'rgba(245,241,230,.7)'; g.font = '24px ' + sans; g.fillText('Detect Early. Protect Better. Grow Smarter.', W / 2, H / 2 + 80);
    g.globalAlpha = 1;
  };
  const scene = (k, p, a) => {
    const [, cap, box] = SCENES[k]; const img = imgs[k];
    // frame
    const fx = 70, fy = 40, fw = W - 140, fh = H - 150;
    g.globalAlpha = a;
    g.save(); g.shadowColor = 'rgba(0,0,0,.45)'; g.shadowBlur = 40; g.shadowOffsetY = 18; g.fillStyle = '#fff'; rr(fx, fy, fw, fh, 18); g.fill(); g.restore();
    g.save(); rr(fx, fy, fw, fh, 18); g.clip();
    g.fillStyle = '#e9e5da'; g.fillRect(fx, fy, fw, 30);
    ['#ef4444', '#eab308', '#22c55e'].forEach((col, i) => { g.fillStyle = col; g.beginPath(); g.arc(fx + 20 + i * 18, fy + 15, 5, 0, 7); g.fill(); });
    // Ken Burns from full view to focus box
    const vx = fx, vy = fy + 30, vw = fw, vh = fh - 30, ar = vw / vh;
    const full = [0, 0, img.width, img.width / ar];
    let [bx0, by0, bx1, by1] = box; let bw = bx1 - bx0, bh = bw / ar; if (bh > by1 - by0) { bh = by1 - by0; bw = bh * ar; }
    const foc = [bx0, by0, bw, bh];
    const e = ease(p);
    const src = full.map((v, i) => v + (foc[i] - v) * e * 0.85);
    g.drawImage(img, src[0], src[1], src[2], src[3], vx, vy, vw, vh);
    g.restore();
    // caption
    const ca = ease((p - 0.05) / 0.15);
    g.globalAlpha = a * ca;
    g.fillStyle = '#a3e635'; g.font = '600 15px ' + sans; g.textAlign = 'left';
    g.fillText(String(k + 1).padStart(2, '0') + ' / ' + String(SCENES.length).padStart(2, '0'), 80, H - 62);
    g.fillStyle = '#f5f1e6'; g.font = '34px ' + serif; g.fillText(cap, 80, H - 26);
    g.globalAlpha = 1;
  };
  const draw = (t) => {
    bg();
    if (t < INTRO) { title('Crop health intelligence', ease(t / 0.8) * (1 - ease((t - INTRO + FADE) / FADE))); return; }
    const st = t - INTRO, k = Math.floor(st / SCENE);
    if (k < SCENES.length) {
      const p = (st - k * SCENE) / SCENE;
      const fin = ease((st - k * SCENE) / FADE), fout = 1 - ease((st - k * SCENE - SCENE + FADE) / FADE);
      scene(k, p, Math.min(fin, k === SCENES.length - 1 ? fout : 1));
      if (k < SCENES.length - 1 && st - k * SCENE > SCENE - FADE) scene(k + 1, 0, ease((st - k * SCENE - SCENE + FADE) / FADE));
      return;
    }
    const ot = t - INTRO - SCENES.length * SCENE;
    title('Try the live demo', ease(ot / 0.8));
  };
  draw(INTRO + 0.4 * SCENE);   // poster frame: overview mid-zoom
  const poster = cv.toDataURL('image/jpeg', 0.85);
  const types = ['video/mp4;codecs=avc1.42E01F', 'video/mp4', 'video/webm;codecs=vp9', 'video/webm'];
  const mime = types.find(t => MediaRecorder.isTypeSupported(t));
  const stream = cv.captureStream(FPS);
  const rec = new MediaRecorder(stream, { mimeType: mime, videoBitsPerSecond: 1800000 });
  const chunks = []; rec.ondataavailable = (e) => e.data.size && chunks.push(e.data);
  const done = new Promise(r => rec.onstop = r);
  rec.start(500);
  const t0 = performance.now();
  await new Promise((res) => { const iv = setInterval(() => { const t = (performance.now() - t0) / 1000; draw(Math.min(t, TOTAL)); if (t >= TOTAL + 0.2) { clearInterval(iv); res(); } }, 1000 / FPS); });
  rec.stop(); await done;
  const blob = new Blob(chunks, { type: mime });
  const b64 = await new Promise(r => { const fr = new FileReader(); fr.onload = () => r(fr.result.split(',')[1]); fr.readAsDataURL(blob); });
  return { mime, b64, poster: poster.split(',')[1], total: TOTAL };
})()`;
const r = await c.evalJs(program);
const ext = r.mime.includes("mp4") ? "mp4" : "webm";
writeFileSync(`${OUT}/tour.${ext}`, Buffer.from(r.b64, "base64"));
writeFileSync(`${OUT}/tour-poster.jpg`, Buffer.from(r.poster, "base64"));
console.log("mime", r.mime, "seconds", r.total, "bytes", Buffer.from(r.b64, "base64").length);
c.close();
