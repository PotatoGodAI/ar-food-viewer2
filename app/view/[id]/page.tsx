"use client";

import { useEffect, useState } from "react";

interface ModelData {
  id: string;
  name: string;
  modelUrl: string;
  usdzUrl?: string;
  isDrive: boolean;
}

function isIOS() {
  if (typeof navigator === "undefined") return false;
  return /iPad|iPhone|iPod/.test(navigator.userAgent) && !(window as Window & { MSStream?: unknown }).MSStream;
}

function isAndroid() {
  if (typeof navigator === "undefined") return false;
  return /Android/.test(navigator.userAgent);
}

export default function ViewPage({ params }: { params: Promise<{ id: string }> }) {
  const [model, setModel] = useState<ModelData | null>(null);
  const [error, setError] = useState("");
  const [id, setId] = useState("");

  useEffect(() => {
    params.then((p) => setId(p.id));
  }, [params]);

  useEffect(() => {
    if (!id) return;
    fetch(`/api/model/${id}`)
      .then((r) => r.json())
      .then((data) => {
        if (data.error) setError(data.error);
        else setModel(data);
      })
      .catch(() => setError("Failed to load model"));
  }, [id]);

  useEffect(() => {
    if (!model) return;
    // Dynamically load model-viewer script
    if (!document.querySelector('script[src*="model-viewer"]')) {
      const script = document.createElement("script");
      script.type = "module";
      script.src = "https://ajax.googleapis.com/ajax/libs/model-viewer/3.5.0/model-viewer.min.js";
      document.head.appendChild(script);
    }
  }, [model]);

  const handleARClick = () => {
    if (!model) return;

    const ios = isIOS();
    const android = isAndroid();

    if (ios && model.usdzUrl) {
      // iOS AR Quick Look — open USDZ directly
      const a = document.createElement("a");
      a.href = model.usdzUrl;
      a.rel = "ar";
      const img = document.createElement("img");
      a.appendChild(img);
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
    } else if (android) {
      // Android Scene Viewer
      const encodedUrl = encodeURIComponent(model.modelUrl);
      const intentUrl = `intent://arvr.google.com/scene-viewer/1.0?file=${encodedUrl}&mode=ar_preferred&title=${encodeURIComponent(model.name)}#Intent;scheme=https;package=com.google.ar.core;action=android.intent.action.VIEW;S.browser_fallback_url=https://developers.google.com/ar;end;`;
      window.location.href = intentUrl;
    } else {
      // Desktop/unsupported — model-viewer handles inline
    }
  };

  if (error) {
    return (
      <div className="min-h-screen bg-[#0a0a0a] text-white flex items-center justify-center p-6">
        <div className="text-center space-y-4">
          <div className="text-5xl">😕</div>
          <h1 className="text-2xl font-bold">Model not found</h1>
          <p className="text-white/40">{error}</p>
          <a href="/" className="inline-block mt-4 text-[#ff6b35] underline">Upload a new model</a>
        </div>
      </div>
    );
  }

  if (!model) {
    return (
      <div className="min-h-screen bg-[#0a0a0a] text-white flex items-center justify-center">
        <div className="text-center space-y-4">
          <div className="w-12 h-12 border-2 border-[#ff6b35] border-t-transparent rounded-full animate-spin mx-auto" />
          <p className="text-white/40 text-sm">Loading model...</p>
        </div>
      </div>
    );
  }

  const ios = isIOS();
  const android = isAndroid();
  const isMobile = ios || android;
  const canAR = (ios && !!model.usdzUrl) || android;

  return (
    <div className="min-h-screen bg-[#0a0a0a] text-white" style={{ fontFamily: "Outfit, sans-serif" }}>
      <link rel="preconnect" href="https://fonts.googleapis.com" />
      <link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Outfit:wght@300;400;700;900&display=swap" />

      {/* Ambient */}
      <div className="fixed inset-0 pointer-events-none">
        <div style={{ position: "absolute", top: "-10%", left: "20%", width: "400px", height: "400px", borderRadius: "50%", background: "rgba(255,107,53,0.12)", filter: "blur(80px)" }} />
      </div>

      <div className="relative z-10 max-w-lg mx-auto px-6 py-10">
        {/* Header */}
        <div className="flex items-center justify-between mb-6">
          <a href="/" style={{ color: "rgba(255,255,255,0.3)", fontSize: "13px", textDecoration: "none" }}>← AR Food Viewer</a>
          {isMobile && (
            <span style={{ fontSize: "11px", color: "rgba(255,255,255,0.2)", letterSpacing: "0.1em" }}>
              {ios ? "🍎 iPhone" : "🤖 Android"}
            </span>
          )}
        </div>

        <h1 style={{ fontSize: "28px", fontWeight: 900, marginBottom: "4px" }}>{model.name}</h1>
        <p style={{ color: "rgba(255,255,255,0.3)", fontSize: "13px", marginBottom: "24px" }}>
          {isMobile ? "View this model in augmented reality" : "3D model preview — open on your phone for AR"}
        </p>

        {/* 3D Viewer */}
        <div style={{ borderRadius: "20px", overflow: "hidden", background: "rgba(255,255,255,0.03)", border: "1px solid rgba(255,255,255,0.08)", marginBottom: "20px" }}>
          {/* @ts-expect-error model-viewer custom element */}
          <model-viewer
            src={model.modelUrl}
            alt={model.name}
            camera-controls
            auto-rotate
            shadow-intensity="1"
            style={{ width: "100%", height: "380px", backgroundColor: "transparent" }}
            ar={canAR ? true : undefined}
            ar-modes={ios ? "quick-look" : "scene-viewer webxr"}
            ios-src={model.usdzUrl || undefined}
          />
        </div>

        {/* AR Button */}
        {canAR ? (
          <button
            onClick={handleARClick}
            style={{
              width: "100%",
              padding: "16px",
              borderRadius: "14px",
              border: "none",
              background: "linear-gradient(135deg, #ff6b35, #f59e0b)",
              color: "#000",
              fontSize: "14px",
              fontWeight: 700,
              letterSpacing: "0.08em",
              textTransform: "uppercase",
              cursor: "pointer",
              marginBottom: "12px",
            }}
          >
            ✦ View in Augmented Reality
          </button>
        ) : (
          <div style={{ background: "rgba(255,255,255,0.04)", border: "1px solid rgba(255,255,255,0.1)", borderRadius: "14px", padding: "16px", textAlign: "center" }}>
            <p style={{ color: "rgba(255,255,255,0.5)", fontSize: "13px", margin: 0 }}>
              📱 Scan the QR code with your phone to view in AR
            </p>
          </div>
        )}

        {/* iOS note if no USDZ */}
        {ios && !model.usdzUrl && (
          <div style={{ background: "rgba(245,158,11,0.08)", border: "1px solid rgba(245,158,11,0.2)", borderRadius: "12px", padding: "12px 16px", marginTop: "12px" }}>
            <p style={{ color: "rgba(245,158,11,0.8)", fontSize: "12px", margin: 0 }}>
              ⚠️ AR Quick Look on iPhone requires a .usdz file. Upload a USDZ version for full iOS AR support.
            </p>
          </div>
        )}

        <p style={{ textAlign: "center", marginTop: "20px", color: "rgba(255,255,255,0.15)", fontSize: "12px" }}>
          Powered by AR Food Viewer · <a href="/" style={{ color: "rgba(255,107,53,0.5)", textDecoration: "none" }}>arfoodviewer.com</a>
        </p>
      </div>
    </div>
  );
}
