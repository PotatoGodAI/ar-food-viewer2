# 🍔 AR Food Viewer

Upload 3D food models, generate a QR code, and let anyone scan it to view the food in **augmented reality** on iPhone or Android.

---

## ✨ Features

- **Drag & drop upload** — GLB, GLTF, USDZ (up to 50MB)
- **Google Drive links** — paste a public Drive link instead of uploading
- **QR code generation** — shareable link + scannable QR
- **iPhone AR** — uses AR Quick Look (requires USDZ)
- **Android AR** — uses Google Scene Viewer (GLB/GLTF)
- **In-browser 3D preview** — powered by Google model-viewer

---

## 🚀 Quick Start (Local Dev)

```bash
git clone https://github.com/YOUR_USERNAME/ar-food-viewer
cd ar-food-viewer
npm install
cp .env.example .env.local
npm run dev
```

Open http://localhost:3000

> In local dev, uploaded files are saved to `public/models/` and metadata is stored in memory (resets on restart). Use Vercel Blob + a database for persistence in production.

---

## 🌐 Deploy to Vercel

### 1. Push to GitHub

```bash
git init
git add .
git commit -m "Initial commit"
gh repo create ar-food-viewer --public --push
```

### 2. Deploy

Connect your GitHub repo at vercel.com/new — it auto-detects Next.js.

### 3. Set Environment Variables

In Vercel dashboard → Settings → Environment Variables:

| Variable                  | Value                          | Required        |
|---------------------------|--------------------------------|-----------------|
| NEXT_PUBLIC_BASE_URL      | https://your-app.vercel.app    | Yes             |
| BLOB_READ_WRITE_TOKEN     | From Vercel Blob store         | For persistence |

### 4. Enable Vercel Blob Storage

1. Vercel dashboard → Storage → Create Database → Blob
2. Copy BLOB_READ_WRITE_TOKEN to env vars
3. Redeploy

---

## 📱 AR Compatibility

| Platform              | Format        | Method                  |
|-----------------------|---------------|-------------------------|
| iPhone / iPad (iOS 12+) | USDZ        | AR Quick Look           |
| Android (ARCore)      | GLB / GLTF    | Google Scene Viewer     |
| Desktop               | Any           | 3D preview only         |

### Getting Free 3D Food Models

- **Sketchfab** — sketchfab.com, search "food", filter downloadable
- **Poly Pizza** — poly.pizza, simple low-poly food
- **Turbosquid Free** — turbosquid.com free section

### Converting GLB → USDZ (for iPhone AR)

- **Mac:** Apple Reality Converter (free, developer.apple.com)
- **Online:** CloudConvert or Convertio

---

## 🏗️ Architecture

```
ar-food-viewer/
├── app/
│   ├── page.tsx                   # Upload UI
│   ├── view/[id]/page.tsx         # AR viewer page
│   └── api/
│       ├── upload/route.ts        # Upload + QR generation
│       └── model/[id]/route.ts    # Model metadata API
├── public/models/                 # Local dev file storage
├── .env.example
└── vercel.json
```

---

## 🔧 Production Upgrades

### Persistent Metadata (Required for Production)

The in-memory modelStore resets on every deployment. Add Vercel KV:

```bash
npm install @vercel/kv
```

```typescript
import { kv } from "@vercel/kv";
// Save
await kv.set(`model:${id}`, JSON.stringify(modelData));
// Load
const model = await kv.get(`model:${id}`);
```

Add KV_REST_API_URL and KV_REST_API_TOKEN from Vercel Storage → KV.

### GLB to USDZ Auto-Conversion

For full iOS AR without requiring users to upload USDZ separately, convert server-side using Apple's usdzconvert in a Docker container, or use a third-party conversion API.

---

## 🛠️ Tech Stack

- **Framework:** Next.js 15 (App Router)
- **3D/AR Viewer:** model-viewer by Google
- **AR iOS:** AR Quick Look (USDZ)
- **AR Android:** Scene Viewer (GLB)
- **QR Code:** qrcode npm package
- **File Storage:** Vercel Blob (prod) / local (dev)
- **Hosting:** Vercel

---

## 📄 License

MIT
