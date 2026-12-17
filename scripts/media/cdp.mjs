// Minimal CDP helper (Node 24 global WebSocket).
import { spawn } from "node:child_process";
import { tmpdir } from "node:os";
import { join } from "node:path";
// Usage: start `npm run dev -- -p 3100`, then `node scripts/media/shots.mjs && node scripts/media/video.mjs`.
// Requires Google Chrome; set CHROME_PATH to override.
export async function launch(port = 9333) {
  const chrome = spawn(process.env.CHROME_PATH ?? "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome", [
    "--headless=new", `--remote-debugging-port=${port}`, `--user-data-dir=${join(tmpdir(), "agrisentinel-media-chrome")}`,
    "--hide-scrollbars", "--no-first-run", "--no-default-browser-check", "--autoplay-policy=no-user-gesture-required", "about:blank",
  ], { stdio: "ignore" });
  let ver;
  for (let i = 0; i < 50 && !ver; i++) { await sleep(200); try { ver = await (await fetch(`http://127.0.0.1:${port}/json/list`)).json(); } catch {} }
  const page = ver.find((t) => t.type === "page");
  const ws = new WebSocket(page.webSocketDebuggerUrl);
  await new Promise((r) => (ws.onopen = r));
  let n = 0; const pending = new Map(); const listeners = [];
  ws.onmessage = (m) => { const d = JSON.parse(m.data); if (d.id && pending.has(d.id)) { const p = pending.get(d.id); pending.delete(d.id); d.error ? p.rej(new Error(JSON.stringify(d.error))) : p.res(d.result); } else listeners.forEach((f) => f(d)); };
  const send = (method, params = {}) => new Promise((res, rej) => { const id = ++n; pending.set(id, { res, rej }); ws.send(JSON.stringify({ id, method, params })); });
  const evalJs = async (expr) => { const r = await send("Runtime.evaluate", { expression: expr, awaitPromise: true, returnByValue: true }); if (r.exceptionDetails) throw new Error(JSON.stringify(r.exceptionDetails)); return r.result.value; };
  const nav = async (url, wait = 3500) => { await send("Page.navigate", { url }); await sleep(wait); };
  return { send, evalJs, nav, close: () => { ws.close(); chrome.kill(); } };
}
export const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
