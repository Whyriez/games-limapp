# Panduan Deploy Production (QinPanel / VPS Linux)

Aplikasi ini sudah dirapikan agar bisa langsung dijalankan sebagai **1 proses Node.js** (`client/dist` disajikan otomatis oleh Express) maupun dipasangkan di belakang **Nginx Reverse Proxy**.

## Prasyarat Server
- **Node.js >= 20** (disarankan LTS 20 atau 22)
- Build tools untuk `better-sqlite3` (jika prebuild tidak tersedia):
  ```bash
  sudo apt-get update && sudo apt-get install -y build-essential python3
  ```

---

## Langkah Deploy

### 1. Install Dependencies
Dari root project:
```bash
npm run install:all
```

### 2. Siapkan Environment Backend
Salin contoh konfigurasi dan sesuaikan:
```bash
cp server/.env.example server/.env
nano server/.env
```
Pastikan nilai production sudah benar:
- `NODE_ENV=production`
- `DEV_MODE=false` dan `ENABLE_DEV_BOTS=false`
- `PASSCODE=...` (wajib ganti dari default)
- `CORS_ORIGIN=https://domain-anda.com` (atau `*` jika diakses multi-domain)
- `GEMINI_API_KEYS="..."` (opsional, untuk fitur AI generator di `/admin`)

### 3. Build Frontend Production
```bash
npm run build
```
Output build berada di `client/dist/` dan otomatis disajikan oleh server Node.js.

### 4. Jalankan Server
Di QinPanel Node Manager, arahkan **Start Command** ke:
```bash
npm start
```
Atau jika menggunakan PM2:
```bash
pm2 start ecosystem.config.cjs --env production
pm2 save
```

> **Catatan Penting:**
> - **Jangan jalankan `node start.js` di production** (`start.js` memakai `nodemon` + Vite dev server; gunakan `npm run dev` hanya untuk development lokal).
> - **Wajib `instances: 1` (single process):** Jangan gunakan PM2 cluster mode (`instances: "max"`), karena room & state game Socket.IO disimpan di memori proses Node.js.
> - **Persistensi data:** Jangan hapus folder `server/data/` saat update/redeploy karena `stats.db` (SQLite leaderboard) dan `words.json` tersimpan di sana.

---

## Konfigurasi Nginx Reverse Proxy (QinPanel)

### Opsi 1: Single-App Proxy (Paling Simpel — Disarankan)
Semua request (UI + `/api` + `/socket.io`) diteruskan ke Node.js di port `4000`:

```nginx
server {
    listen 80;
    server_name game.domainanda.com;

    location / {
        proxy_pass http://127.0.0.1:4000;
        proxy_http_version 1.1;

        # Wajib untuk WebSocket (Socket.IO)
        proxy_set_header Upgrade $http_upgrade;
        proxy_set_header Connection "upgrade";

        proxy_set_header Host $host;
        proxy_set_header X-Real-IP $remote_addr;
        proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
        proxy_set_header X-Forwarded-Proto $scheme;
        proxy_read_timeout 86400s;
        proxy_send_timeout 86400s;
    }
}
```

### Opsi 2: Static Nginx + Proxy API & WebSocket (Paling Hemat RAM)
Nginx melayani file statis `client/dist` langsung, dan hanya meneruskan `/api`, `/socket.io`, serta `/health` ke Node.js:

```nginx
server {
    listen 80;
    server_name game.domainanda.com;

    root /path/ke/undercover-stealth/client/dist;
    index index.html;

    location /assets/ {
        expires 1y;
        add_header Cache-Control "public, immutable";
    }

    location /api/ {
        proxy_pass http://127.0.0.1:4000;
        proxy_http_version 1.1;
        proxy_set_header Host $host;
        proxy_set_header X-Real-IP $remote_addr;
        proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
        proxy_set_header X-Forwarded-Proto $scheme;
    }

    location /socket.io/ {
        proxy_pass http://127.0.0.1:4000;
        proxy_http_version 1.1;
        proxy_set_header Upgrade $http_upgrade;
        proxy_set_header Connection "upgrade";
        proxy_set_header Host $host;
        proxy_set_header X-Real-IP $remote_addr;
        proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
        proxy_set_header X-Forwarded-Proto $scheme;
        proxy_read_timeout 86400s;
        proxy_send_timeout 86400s;
    }

    location /health {
        proxy_pass http://127.0.0.1:4000;
    }

    location / {
        try_files $uri $uri/ /index.html;
    }
}
```
