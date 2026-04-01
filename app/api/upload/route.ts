import { NextRequest, NextResponse } from "next/server";
import { v4 as uuidv4 } from "uuid";
import QRCode from "qrcode";

// ── Storage helpers ──────────────────────────────────────────────────────────
// We use Vercel Blob when BLOB_READ_WRITE_TOKEN is set,
// otherwise fall back to local /public/models (dev only).

type BlobPutFn = (pathname: string, body: Buffer, opts: { access: "public"; contentType: string }) => Promise<{ url: string }>;
let blobPut: BlobPutFn | null = null;

async function getBlobPut(): Promise<BlobPutFn | null> {
  if (blobPut) return blobPut;
  if (process.env.BLOB_READ_WRITE_TOKEN) {
    const { put } = await import("@vercel/blob");
    blobPut = put as unknown as BlobPutFn;
  }
  return blobPut;
}

// In-memory metadata store (resets on redeploy — see README for DB setup)
export const modelStore = new Map<string, {
  name: string;
  modelUrl: string;
  usdzUrl?: string;
  driveFileId?: string;
}>();

// ── Google Drive helpers ─────────────────────────────────────────────────────
function extractDriveFileId(url: string): string | null {
  const patterns = [
    /\/file\/d\/([a-zA-Z0-9_-]+)/,
    /[?&]id=([a-zA-Z0-9_-]+)/,
  ];
  for (const p of patterns) {
    const m = url.match(p);
    if (m) return m[1];
  }
  return null;
}

function driveDirectUrl(fileId: string) {
  return `https://drive.google.com/uc?export=download&id=${fileId}`;
}

// ── Route handler ────────────────────────────────────────────────────────────
export async function POST(req: NextRequest) {
  try {
    const formData = await req.formData();
    const file = formData.get("file") as File | null;
    const driveUrl = formData.get("driveUrl") as string | null;
    const name = (formData.get("name") as string)?.trim() || "3D Model";

    const id = uuidv4();
    const baseUrl =
      process.env.NEXT_PUBLIC_BASE_URL ||
      (req.headers.get("x-forwarded-host")
        ? `https://${req.headers.get("x-forwarded-host")}`
        : `http://${req.headers.get("host")}`);

    let modelUrl = "";
    let usdzUrl: string | undefined;

    if (file) {
      const ext = file.name.split(".").pop()?.toLowerCase();
      if (!["glb", "gltf", "usdz"].includes(ext || "")) {
        return NextResponse.json(
          { error: "Invalid file type. Supported: .glb, .gltf, .usdz" },
          { status: 400 }
        );
      }

      const bytes = Buffer.from(await file.arrayBuffer());
      const contentType =
        ext === "usdz"
          ? "model/vnd.usdz+zip"
          : ext === "gltf"
          ? "model/gltf+json"
          : "model/gltf-binary";

      const putFn = await getBlobPut();
      if (putFn) {
        // Vercel Blob (production)
        const blob = await putFn(`models/${id}.${ext}`, bytes, {
          access: "public",
          contentType,
        });
        modelUrl = blob.url;
      } else {
        // Local fallback (development)
        const { writeFile, mkdir } = await import("fs/promises");
        const path = await import("path");
        const uploadDir = path.join(process.cwd(), "public", "models");
        await mkdir(uploadDir, { recursive: true });
        await writeFile(path.join(uploadDir, `${id}.${ext}`), bytes);
        modelUrl = `${baseUrl}/models/${id}.${ext}`;
      }

      if (ext === "usdz") usdzUrl = modelUrl;

    } else if (driveUrl) {
      const fileId = extractDriveFileId(driveUrl);
      if (!fileId) {
        return NextResponse.json(
          { error: "Invalid Google Drive URL. Share a public file link." },
          { status: 400 }
        );
      }
      modelUrl = driveDirectUrl(fileId);
      // Detect format from URL if possible; Drive serves USDZ as-is
      if (driveUrl.toLowerCase().includes("usdz")) usdzUrl = modelUrl;

    } else {
      return NextResponse.json({ error: "No file or Drive URL provided" }, { status: 400 });
    }

    modelStore.set(id, { name, modelUrl, usdzUrl });

    const viewUrl = `${baseUrl}/view/${id}`;
    const qrCode = await QRCode.toDataURL(viewUrl, {
      width: 400,
      margin: 2,
      color: { dark: "#000000", light: "#ffffff" },
      errorCorrectionLevel: "M",
    });

    return NextResponse.json({ qrCode, viewUrl, id, name });

  } catch (err) {
    console.error("Upload error:", err);
    return NextResponse.json({ error: "Upload failed. Please try again." }, { status: 500 });
  }
}
