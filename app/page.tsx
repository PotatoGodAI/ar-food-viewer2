"use client";

import { useState, useRef } from "react";
import Image from "next/image";

export default function Home() {
  const [file, setFile] = useState<File | null>(null);
  const [driveUrl, setDriveUrl] = useState("");
  const [modelName, setModelName] = useState("");
  const [uploading, setUploading] = useState(false);
  const [qrData, setQrData] = useState<{ qrCode: string; viewUrl: string } | null>(null);
  const [error, setError] = useState("");
  const [dragOver, setDragOver] = useState(false);
  const fileRef = useRef<HTMLInputElement>(null);

  const handleFile = (f: File) => {
    const ext = f.name.split(".").pop()?.toLowerCase();
    if (!["glb", "gltf", "usdz"].includes(ext || "")) {
      setError("Please upload a .glb, .gltf, or .usdz file");
      return;
    }
    setFile(f);
    setDriveUrl("");
    setError("");
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    setDragOver(false);
    const f = e.dataTransfer.files[0];
    if (f) handleFile(f);
  };

  const handleUpload = async () => {
    if (!file && !driveUrl) {
      setError("Please select a file or enter a Google Drive link");
      return;
    }
    setUploading(true);
    setError("");

    try {
      const formData = new FormData();
      if (file) formData.append("file", file);
      if (driveUrl) formData.append("driveUrl", driveUrl);
      if (modelName) formData.append("name", modelName);

      const res = await fetch("/api/upload", { method: "POST", body: formData });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Upload failed");
      setQrData(data);
    } catch (e: unknown) {
      setError(e instanceof Error ? e.message : "Upload failed");
    } finally {
      setUploading(false);
    }
  };

  const reset = () => {
    setFile(null);
    setDriveUrl("");
    setModelName("");
    setQrData(null);
    setError("");
  };

  return (
    <main className="min-h-screen bg-[#0a0a0a] text-white font-[Outfit,sans-serif]">
      <div className="fixed inset-0 pointer-events-none">
        <div className="absolute top-[-20%] left-[10%] w-[600px] h-[600px] rounded-full bg-[#ff6b35]/10 blur-[120px]" />
        <div className="absolute bottom-[-10%] right-[5%] w-[500px] h-[500px] rounded-full bg-[#7c3aed]/10 blur-[100px]" />
      </div>

      <div className="relative z-10 max-w-2xl mx-auto px-6 py-16">
        <div className="text-center mb-14">
          <div className="inline-flex items-center gap-2 bg-white/5 border border-white/10 rounded-full px-4 py-1.5 text-xs text-white/50 tracking-widest uppercase mb-6">
            <span className="w-1.5 h-1.5 rounded-full bg-[#ff6b35] animate-pulse inline-block" />
            AR Food Viewer
          </div>
          <h1 className="text-5xl font-black tracking-tight mb-3 leading-tight">
            Scan to see{" "}
            <span className="text-transparent bg-clip-text bg-gradient-to-r from-[#ff6b35] to-[#f59e0b]">
              food in AR
            </span>
          </h1>
          <p className="text-white/40 text-lg font-light">
            Upload a 3D food model · Get a QR code · View in augmented reality
          </p>
        </div>

        {!qrData ? (
          <div className="space-y-4">
            <div
              onDragOver={(e) => { e.preventDefault(); setDragOver(true); }}
              onDragLeave={() => setDragOver(false)}
              onDrop={handleDrop}
              onClick={() => fileRef.current?.click()}
              className={`relative cursor-pointer rounded-2xl border-2 border-dashed transition-all duration-300 p-12 text-center
                ${dragOver ? "border-[#ff6b35] bg-[#ff6b35]/5" : "border-white/10 bg-white/[0.02] hover:border-white/20 hover:bg-white/[0.04]"}
                ${file ? "border-green-500/40 bg-green-500/5" : ""}`}
            >
              <input
                ref={fileRef}
                type="file"
                accept=".glb,.gltf,.usdz"
                className="hidden"
                onChange={(e) => e.target.files?.[0] && handleFile(e.target.files[0])}
              />
              {file ? (
                <div className="space-y-2">
                  <div className="text-4xl">📦</div>
                  <p className="font-semibold text-white">{file.name}</p>
                  <p className="text-white/40 text-sm">{(file.size / 1024 / 1024).toFixed(2)} MB</p>
                  <button
                    onClick={(e) => { e.stopPropagation(); setFile(null); }}
                    className="text-xs text-white/30 hover:text-white/60 underline mt-2"
                  >
                    Remove
                  </button>
                </div>
              ) : (
                <div className="space-y-3">
                  <div className="text-5xl">🍔</div>
                  <p className="font-semibold text-white/80">Drop your 3D model here</p>
                  <p className="text-white/30 text-sm">GLB · GLTF · USDZ — up to 50MB</p>
                </div>
              )}
            </div>

            <div className="flex items-center gap-4">
              <div className="flex-1 h-px bg-white/10" />
              <span className="text-white/20 text-xs tracking-widest">OR</span>
              <div className="flex-1 h-px bg-white/10" />
            </div>

            <input
              type="url"
              placeholder="Paste Google Drive link  (drive.google.com/file/d/...)"
              value={driveUrl}
              onChange={(e) => { setDriveUrl(e.target.value); setFile(null); setError(""); }}
              className="w-full bg-white/[0.03] border border-white/10 rounded-xl px-4 py-4 text-white placeholder-white/20 focus:outline-none focus:border-white/25 text-sm transition-colors"
            />

            <input
              type="text"
              placeholder="Model name (optional)  — e.g. Wagyu Burger"
              value={modelName}
              onChange={(e) => setModelName(e.target.value)}
              className="w-full bg-white/[0.03] border border-white/10 rounded-xl px-4 py-4 text-white placeholder-white/20 focus:outline-none focus:border-white/25 text-sm transition-colors"
            />

            {error && (
              <div className="bg-red-500/10 border border-red-500/20 rounded-xl px-4 py-3 text-red-400 text-sm">
                {error}
              </div>
            )}

            <button
              onClick={handleUpload}
              disabled={uploading || (!file && !driveUrl)}
              className="w-full py-4 rounded-xl font-bold text-sm tracking-wider uppercase transition-all duration-300
                bg-gradient-to-r from-[#ff6b35] to-[#f59e0b] text-black
                hover:shadow-[0_0_40px_rgba(255,107,53,0.4)] hover:scale-[1.01]
                disabled:opacity-30 disabled:cursor-not-allowed disabled:hover:scale-100 disabled:hover:shadow-none"
            >
              {uploading ? "Processing..." : "Generate AR QR Code →"}
            </button>
          </div>
        ) : (
          <div className="text-center space-y-6">
            <div className="bg-white/[0.03] border border-white/10 rounded-2xl p-8 space-y-6">
              <div>
                <p className="text-white/40 text-sm uppercase tracking-widest mb-1">Your AR QR Code</p>
                <p className="font-bold text-xl">{modelName || "3D Model"}</p>
              </div>

              <div className="flex justify-center">
                <div className="bg-white rounded-2xl p-4 shadow-[0_0_60px_rgba(255,107,53,0.2)]">
                  <Image src={qrData.qrCode} alt="QR Code" width={220} height={220} />
                </div>
              </div>

              <div className="space-y-2">
                <p className="text-white/40 text-sm">Scan with your phone camera</p>
                <div className="flex justify-center gap-3 text-xs text-white/30">
                  <span>🍎 iPhone — AR Quick Look</span>
                  <span>·</span>
                  <span>🤖 Android — Scene Viewer</span>
                </div>
              </div>

              <div className="flex gap-2">
                <input
                  readOnly
                  value={qrData.viewUrl}
                  className="flex-1 bg-white/5 border border-white/10 rounded-xl px-3 py-2.5 text-white/50 text-xs focus:outline-none"
                />
                <button
                  onClick={() => navigator.clipboard.writeText(qrData.viewUrl)}
                  className="px-4 py-2.5 bg-white/10 hover:bg-white/15 rounded-xl text-xs transition-colors"
                >
                  Copy
                </button>
              </div>
            </div>

            <button onClick={reset} className="text-white/30 hover:text-white/60 text-sm underline transition-colors">
              ← Upload another model
            </button>
          </div>
        )}

        {!qrData && (
          <div className="mt-16 grid grid-cols-3 gap-6 text-center">
            {[
              { icon: "📤", step: "01", title: "Upload", desc: "GLB, GLTF, or USDZ from your device or Google Drive" },
              { icon: "🔲", step: "02", title: "Get QR", desc: "We generate a shareable QR code instantly" },
              { icon: "✨", step: "03", title: "View in AR", desc: "Scan with iPhone or Android to see food in AR" },
            ].map((item) => (
              <div key={item.step} className="space-y-3">
                <div className="text-3xl">{item.icon}</div>
                <div className="text-xs text-[#ff6b35] tracking-widest font-bold">{item.step}</div>
                <div className="font-semibold text-sm">{item.title}</div>
                <div className="text-white/30 text-xs leading-relaxed">{item.desc}</div>
              </div>
            ))}
          </div>
        )}
      </div>
    </main>
  );
}
