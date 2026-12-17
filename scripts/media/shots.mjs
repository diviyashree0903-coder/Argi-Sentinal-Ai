import { writeFileSync, mkdirSync } from "node:fs";
import { launch, sleep } from "./cdp.mjs";
const OUT = new URL("../../public/media", import.meta.url).pathname;
mkdirSync(OUT, { recursive: true });
const B = "http://localhost:3100";
const c = await launch();
await c.send("Page.enable");
const size = async (w, h, dpr, mobile = false) => c.send("Emulation.setDeviceMetricsOverride", { width: w, height: h, deviceScaleFactor: dpr, mobile });
const login = async (email) => {
  await c.nav(B + "/login", 2500);
  await c.evalJs(`localStorage.setItem('as-theme','light'); localStorage.setItem('as-lang','en'); fetch('/api/v1/auth/login',{method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify({identifier:'${email}',password:'Demo@1234',remember:true})}).then(r=>r.status)`);
};
const shot = async (path, file, wait = 4500) => {
  await c.nav(B + path, wait);
  await c.evalJs(`document.querySelectorAll('nextjs-portal').forEach(e=>e.remove()); window.scrollTo(0,0); 1`);
  await sleep(400);
  const r = await c.send("Page.captureScreenshot", { format: "jpeg", quality: 82 });
  writeFileSync(`${OUT}/${file}.jpg`, Buffer.from(r.data, "base64"));
  console.log("saved", file);
};
await size(1440, 900, 1.5);
await login("farmer@demo.agrisentinel.ai");
// populate the assistant conversation
await c.evalJs(`fetch('/api/v1/farms').then(r=>r.json()).then(j=>{const f=(j.data?.farms??j.farms??j.data??[])[0]; return fetch('/api/v1/ai/chat',{method:'DELETE',headers:{'content-type':'application/json'},body:JSON.stringify({farmId:f.id})}).then(()=>fetch('/api/v1/ai/chat',{method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify({farmId:f.id,message:'Which zone needs attention first and why?',language:'en'})})).then(r=>r.status)})`).then(console.log);
await shot("/dashboard", "overview", 6000);
await shot("/dashboard/health", "health");
await shot("/dashboard/satellite", "satellite", 6000);
await shot("/dashboard/sensors", "sensors");
await shot("/dashboard/weather", "weather");
await shot("/dashboard/irrigation", "irrigation");
await shot("/dashboard/assistant", "assistant");
await shot("/dashboard/scanner", "scanner");
await size(390, 844, 2, true);
await shot("/dashboard", "mobile-overview", 5000);
await shot("/dashboard/alerts", "mobile-alerts", 5000);
await size(1440, 900, 1.5);
await login("expert@demo.agrisentinel.ai");
await shot("/dashboard/expert", "expert");
c.close();
