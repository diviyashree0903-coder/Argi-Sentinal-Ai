# Deploying to Hostinger

AgriSentinel is a Next.js app with a Node.js server (API routes, sign-in, database file), so it needs a Hostinger plan that runs **Node.js**: Business or Cloud web hosting (Node.js Web Apps), or a VPS. Single and Premium shared plans only serve static files and **can't** run it.

## Option A: Node.js Web App (hPanel)

1. hPanel → **Websites** → **Add website** → **Node.js Apps** → **Upload your website files**, and choose `agrisentinel-hostinger.zip`. `package.json` sits at the top level of the zip.
2. Build settings (usually detected automatically):
   - Framework: **Next.js**
   - Node version: **20.x or 22.x** (20.9 or newer is required)
   - Install: `npm install`, Build: `npm run build` (runs `next build --webpack`), Start: `npm start`, Output directory: `.next`
3. Environment variables: add only `JWT_SECRET` (a 64-character random string; the zip's `.env.production` has one) and `DATA_DIR` = `.data`. Delete the optional rows (AI_SERVICE_URL, GOOGLE_*, COPERNICUS_*): hPanel won't continue while a row is empty.
4. Deploy, then open the domain and sign in with `farmer@demo.agrisentinel.ai` / `Demo@1234`.

## Option B: VPS (Ubuntu)

```bash
# Node 22 + PM2
curl -fsSL https://deb.nodesource.com/setup_22.x | sudo -E bash - && sudo apt-get install -y nodejs unzip
sudo npm i -g pm2
mkdir -p ~/agrisentinel && cd ~/agrisentinel && unzip ~/agrisentinel-hostinger.zip
npm ci && npm run build
PORT=3000 pm2 start npm --name agrisentinel -- start && pm2 save && pm2 startup
```

Then put Nginx (or Hostinger's VPS panel proxy) in front of port 3000, and enable HTTPS. Sign-in cookies are marked Secure in production, so **sign-in needs HTTPS** on a real domain.

## Notes

- **Data** is stored in `.data/db.json`, created and seeded on first start. Redeploying with a fresh upload may reset it. Back up `.data/` before redeploying, or set `DATA_DIR` to a folder outside the app directory.
- **Demo data** (demo users and the demo farm) is seeded automatically. Admins can reset it from **Demo Control**.
- Weather uses Open-Meteo (no key needed), so the server needs outbound internet access. Without it, the app falls back to labelled simulated weather.
