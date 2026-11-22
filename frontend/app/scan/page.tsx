"use client";

import React, { useState, useRef, useEffect } from "react";
import { useRouter } from "next/navigation";
import {
  Upload,
  Camera,
  Sparkles,
  FileText,
  AlertCircle,
  CheckCircle2,
  RefreshCw,
  Eye,
  ShieldAlert,
  ArrowRight,
  ShieldCheck,
  Key,
  Cpu,
  Check,
} from "lucide-react";
import { Header } from "@/components/Header";
import { api } from "@/lib/api";

const DEMO_PACKAGES = [
  {
    id: "zincovit",
    name: "Zincovit Blister Pack",
    desc: "Multivitamin, Multimineral with Grape Seed Extract; Apex Laboratories.",
    status: "Authentic Sample",
    tagColor: "bg-emerald-50 text-emerald-700 border-emerald-200",
  },
  {
    id: "dolo",
    name: "Dolo 650 Blister",
    desc: "Valid Paracetamol 650mg, authentic Micro Labs packaging.",
    status: "Valid Packaging",
    tagColor: "bg-emerald-50 text-emerald-700 border-emerald-200",
  },
  {
    id: "augmentin",
    name: "Augmentin 625 Duo",
    desc: "Amoxicillin & Clavulanate; medicine expiring within 30 days.",
    status: "Expiring Soon",
    tagColor: "bg-amber-50 text-amber-700 border-amber-200",
  },
  {
    id: "azithral",
    name: "Azithral 500 (Suspected)",
    desc: "Missing batch number imprint, labeled manufacturer discrepancy.",
    status: "Inconsistency Flagged",
    tagColor: "bg-rose-50 text-rose-700 border-rose-200",
  },
  {
    id: "pan",
    name: "Pan 40 Blister",
    desc: "Pantoprazole 40mg with expired date (01/2024).",
    status: "Expired Sample",
    tagColor: "bg-rose-50 text-rose-700 border-rose-200",
  },
];

export default function ScanPage() {
  const router = useRouter();
  const fileInputRef = useRef<HTMLInputElement>(null);
  const videoRef = useRef<HTMLVideoElement>(null);

  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);
  const [imageType, setImageType] = useState<"front" | "back" | "side">("front");
  const [cameraActive, setCameraActive] = useState(false);
  const [stream, setStream] = useState<MediaStream | null>(null);

  // Vision LLM Settings
  const [geminiKey, setGeminiKey] = useState<string>("");
  const [isKeySaved, setIsKeySaved] = useState(false);
  const [showKeyInput, setShowKeyInput] = useState(false);

  const [isProcessing, setIsProcessing] = useState(false);
  const [currentStep, setCurrentStep] = useState(0);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  useEffect(() => {
    if (typeof window !== "undefined") {
      const savedKey = localStorage.getItem("gemini_api_key") || process.env.NEXT_PUBLIC_GEMINI_API_KEY || "";
      if (savedKey) {
        setGeminiKey(savedKey);
        setIsKeySaved(true);
        localStorage.setItem("gemini_api_key", savedKey);
      }
    }
  }, []);

  const handleSaveKey = () => {
    if (typeof window !== "undefined") {
      if (geminiKey.trim()) {
        localStorage.setItem("gemini_api_key", geminiKey.trim());
        setIsKeySaved(true);
      } else {
        localStorage.removeItem("gemini_api_key");
        setIsKeySaved(false);
      }
    }
  };

  const STEPS = [
    "Validating packaging image geometry and resolution...",
    "OpenCV preprocessing: Bilateral filtering & contrast enhancement...",
    "Multimodal Vision LLM analyzing packaging photo directly...",
    "Extracting brand, active chemical molecules & dosage strength...",
    "Extracting batch/lot number, manufacturing date & expiry date...",
    "Evaluating statutory packaging integrity & label compliance...",
    "Auto-cataloging medicine into clinical reference database...",
    "Synthesizing comprehensive medicine verification report...",
  ];

  // Start webcam
  const startCamera = async () => {
    try {
      setErrorMessage(null);
      const mediaStream = await navigator.mediaDevices.getUserMedia({
        video: { facingMode: "environment", width: { ideal: 1280 }, height: { ideal: 720 } },
      });
      setStream(mediaStream);
      setCameraActive(true);
      if (videoRef.current) {
        videoRef.current.srcObject = mediaStream;
      }
    } catch (err: any) {
      setErrorMessage("Unable to access camera. Please allow webcam permissions or upload an image.");
    }
  };

  // Stop webcam
  const stopCamera = () => {
    if (stream) {
      stream.getTracks().forEach((track) => track.stop());
      setStream(null);
    }
    setCameraActive(false);
  };

  // Capture frame from webcam
  const capturePhoto = () => {
    if (!videoRef.current) return;
    const canvas = document.createElement("canvas");
    canvas.width = videoRef.current.videoWidth || 1280;
    canvas.height = videoRef.current.videoHeight || 720;
    const ctx = canvas.getContext("2d");
    if (ctx) {
      ctx.drawImage(videoRef.current, 0, 0, canvas.width, canvas.height);
      canvas.toBlob((blob) => {
        if (blob) {
          const file = new File([blob], `webcam_scan_${Date.now()}.jpg`, { type: "image/jpeg" });
          setSelectedFile(file);
          setPreviewUrl(URL.createObjectURL(file));
          stopCamera();
        }
      }, "image/jpeg");
    }
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files[0]) {
      const file = e.target.files[0];
      setSelectedFile(file);
      setPreviewUrl(URL.createObjectURL(file));
      setErrorMessage(null);
    }
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    if (e.dataTransfer.files && e.dataTransfer.files[0]) {
      const file = e.dataTransfer.files[0];
      setSelectedFile(file);
      setPreviewUrl(URL.createObjectURL(file));
      setErrorMessage(null);
    }
  };

  // Trigger full pipeline
  const executeScan = async (demoKey?: string) => {
    setIsProcessing(true);
    setErrorMessage(null);
    setCurrentStep(0);

    const interval = setInterval(() => {
      setCurrentStep((prev) => (prev < STEPS.length - 1 ? prev + 1 : prev));
    }, 700);

    try {
      const formData = new FormData();
      if (demoKey) {
        formData.append("demo_sample", demoKey);
      } else if (selectedFile) {
        formData.append("file", selectedFile);
        if (geminiKey) {
          formData.append("gemini_api_key", geminiKey);
        }
      } else {
        throw new Error("Please select an image file or choose an academic demo package.");
      }

      const scanResult = await api.scans.create(formData);
      clearInterval(interval);
      router.push(`/scan/${scanResult.id}`);
    } catch (err: any) {
      clearInterval(interval);
      setIsProcessing(false);
      setErrorMessage(err.message || "Failed to process scan. Please try again.");
    }
  };

  return (
    <div className="flex flex-col min-h-screen">
      <Header
        title="Medicine Packaging Scanner"
        subtitle="Upload ANY medicine packaging photo. Vision LLMs directly read brand, ingredients, batch, and expiry."
        breadcrumbs={[{ label: "Scan" }]}
      />

      <main className="p-6 md:p-8 space-y-6 max-w-6xl mx-auto w-full">
        {errorMessage && (
          <div className="p-4 rounded-2xl bg-rose-50 border border-rose-200 text-rose-800 text-xs flex items-center gap-2">
            <AlertCircle className="w-4 h-4 shrink-0 text-rose-600" />
            <span>{errorMessage}</span>
          </div>
        )}

        {/* Vision LLM Configuration Bar */}
        <div className="med-card p-4 bg-gradient-to-r from-slate-900 via-[#123047] to-slate-900 text-white rounded-2xl shadow-md border-0">
          <div className="flex flex-col md:flex-row items-start md:items-center justify-between gap-4">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-xl bg-teal-500/20 border border-teal-400/30 flex items-center justify-center text-[#20B8A6]">
                <Cpu className="w-5 h-5" />
              </div>
              <div>
                <div className="flex items-center gap-2">
                  <h4 className="text-sm font-bold">Multimodal AI Vision Pipeline</h4>
                  <span className="text-[10px] font-semibold px-2 py-0.5 rounded-full bg-teal-400/20 text-[#20B8A6] border border-teal-400/30">
                    {isKeySaved ? "Google Gemini Vision Active" : "High-Precision Computer Vision Active"}
                  </span>
                </div>
                <p className="text-xs text-slate-300 mt-0.5">
                  Reads ANY real medicine packaging photo directly and auto-registers newly scanned medicines into the catalog.
                </p>
              </div>
            </div>

            <button
              type="button"
              onClick={() => setShowKeyInput(!showKeyInput)}
              className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-white/10 hover:bg-white/20 text-xs font-semibold text-slate-200 border border-white/10 transition-colors"
            >
              <Key className="w-3.5 h-3.5 text-[#20B8A6]" />
              <span>{showKeyInput ? "Close Key Settings" : isKeySaved ? "Change Gemini Key" : "Set Gemini API Key"}</span>
            </button>
          </div>

          {showKeyInput && (
            <div className="mt-4 pt-4 border-t border-white/10 flex flex-col sm:flex-row items-center gap-3">
              <input
                type="password"
                placeholder="Paste Google Gemini API Key (e.g. AIzaSy...)"
                value={geminiKey}
                onChange={(e) => setGeminiKey(e.target.value)}
                className="flex-1 w-full px-3 py-2 rounded-xl bg-slate-800/80 border border-slate-700 text-xs text-white placeholder-slate-400 focus:outline-none focus:border-teal-400"
              />
              <button
                type="button"
                onClick={handleSaveKey}
                className="w-full sm:w-auto px-4 py-2 rounded-xl bg-[#20B8A6] hover:bg-[#189b8c] text-white text-xs font-bold transition-colors flex items-center justify-center gap-1.5"
              >
                <Check className="w-3.5 h-3.5" />
                <span>Save Key</span>
              </button>
              {isKeySaved && (
                <span className="text-[11px] text-teal-400 font-medium">✓ Key active in browser session</span>
              )}
            </div>
          )}
        </div>

        {/* Processing Modal Overlay */}
        {isProcessing && (
          <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-sm z-50 flex items-center justify-center p-4">
            <div className="bg-white rounded-3xl p-8 max-w-md w-full shadow-2xl border border-slate-100 space-y-6 text-center animate-in fade-in zoom-in-95 duration-200">
              <div className="w-16 h-16 rounded-2xl bg-teal-50 border border-teal-200 flex items-center justify-center mx-auto text-[#20B8A6] animate-pulse">
                <RefreshCw className="w-8 h-8 animate-spin" />
              </div>

              <div>
                <h3 className="text-lg font-bold text-slate-900">Multimodal AI Vision in Progress</h3>
                <p className="text-xs text-slate-500 mt-1">
                  Analyzing packaging photo, extracting chemical composition, and screening statutory compliance...
                </p>
              </div>

              <div className="space-y-2.5 text-left bg-slate-50 p-4 rounded-2xl border border-slate-100">
                {STEPS.map((step, idx) => {
                  const isDone = idx < currentStep;
                  const isCurrent = idx === currentStep;

                  return (
                    <div key={idx} className="flex items-center gap-2.5 text-xs">
                      {isDone ? (
                        <CheckCircle2 className="w-4 h-4 text-emerald-500 shrink-0" />
                      ) : isCurrent ? (
                        <div className="w-4 h-4 rounded-full border-2 border-teal-500 border-t-transparent animate-spin shrink-0"></div>
                      ) : (
                        <div className="w-4 h-4 rounded-full bg-slate-200 shrink-0"></div>
                      )}
                      <span
                        className={`truncate ${
                          isDone
                            ? "text-slate-400 line-through"
                            : isCurrent
                            ? "font-bold text-teal-900"
                            : "text-slate-400"
                        }`}
                      >
                        {step}
                      </span>
                    </div>
                  );
                })}
              </div>

              <p className="text-[11px] text-slate-400">
                Please hold on while the Multimodal Vision model interprets packaging text and checks safety compliance.
              </p>
            </div>
          </div>
        )}

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
          {/* Main Upload / Camera Column (2 cols) */}
          <div className="lg:col-span-2 space-y-6">
            <div className="med-card p-6 space-y-6">
              {/* Packaging Angle Selector */}
              <div className="flex items-center justify-between pb-4 border-b border-slate-100">
                <div>
                  <h3 className="text-sm font-bold text-slate-900">Packaging View Angle</h3>
                  <p className="text-xs text-slate-500">Select angle to optimize text detection</p>
                </div>
                <div className="flex items-center gap-1.5 p-1 bg-slate-100 rounded-xl">
                  {(["front", "back", "side"] as const).map((angle) => (
                    <button
                      key={angle}
                      type="button"
                      onClick={() => setImageType(angle)}
                      className={`px-3 py-1 text-xs font-semibold rounded-lg capitalize transition-all ${
                        imageType === angle
                          ? "bg-white text-slate-900 shadow-sm"
                          : "text-slate-500 hover:text-slate-800"
                      }`}
                    >
                      {angle} View
                    </button>
                  ))}
                </div>
              </div>

              {/* Upload Dropzone / Camera View */}
              {cameraActive ? (
                <div className="relative rounded-2xl overflow-hidden bg-black aspect-video flex items-center justify-center border-2 border-teal-500">
                  <video ref={videoRef} autoPlay playsInline className="w-full h-full object-cover" />
                  <div className="absolute bottom-4 left-0 right-0 flex items-center justify-center gap-4 z-10">
                    <button
                      onClick={capturePhoto}
                      className="px-6 py-2.5 rounded-full bg-teal-500 hover:bg-teal-400 text-white font-bold text-xs shadow-lg transition-transform hover:scale-105"
                    >
                      Capture Frame
                    </button>
                    <button
                      onClick={stopCamera}
                      className="px-4 py-2.5 rounded-full bg-white/20 hover:bg-white/30 text-white font-medium text-xs backdrop-blur-md"
                    >
                      Cancel
                    </button>
                  </div>
                </div>
              ) : previewUrl ? (
                <div className="relative rounded-2xl overflow-hidden bg-slate-900 aspect-video flex items-center justify-center group border border-slate-200">
                  <img src={previewUrl} alt="Preview" className="w-full h-full object-contain" />
                  <div className="absolute inset-0 bg-slate-900/40 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center gap-3">
                    <button
                      onClick={() => fileInputRef.current?.click()}
                      className="px-4 py-2 rounded-xl bg-white text-slate-800 text-xs font-semibold shadow hover:bg-slate-50"
                    >
                      Replace Image
                    </button>
                    <button
                      onClick={() => {
                        setSelectedFile(null);
                        setPreviewUrl(null);
                      }}
                      className="px-4 py-2 rounded-xl bg-rose-600 text-white text-xs font-semibold shadow hover:bg-rose-500"
                    >
                      Remove
                    </button>
                  </div>
                </div>
              ) : (
                <div
                  onDragOver={(e) => e.preventDefault()}
                  onDrop={handleDrop}
                  onClick={() => fileInputRef.current?.click()}
                  className="rounded-2xl border-2 border-dashed border-slate-300 hover:border-teal-500 p-8 flex flex-col items-center justify-center text-center cursor-pointer transition-colors bg-slate-50/50 hover:bg-teal-50/20 aspect-video"
                >
                  <div className="w-14 h-14 rounded-2xl bg-teal-500/10 border border-teal-500/20 flex items-center justify-center text-[#20B8A6] mb-4">
                    <Upload className="w-6 h-6" />
                  </div>
                  <h4 className="text-sm font-bold text-slate-900">Upload ANY Medicine Photo Here</h4>
                  <p className="text-xs text-slate-500 mt-1 max-w-sm">
                    Blister strips, bottles, cartons, or tubes. The Vision LLM will read the photo and extract the exact brand, active ingredients, batch, and expiry date.
                  </p>
                  <button
                    type="button"
                    className="mt-4 px-4 py-2 rounded-xl bg-white border border-slate-200 text-slate-700 text-xs font-semibold hover:bg-slate-50 shadow-sm"
                  >
                    Browse Local File
                  </button>
                </div>
              )}

              <input
                ref={fileInputRef}
                type="file"
                accept="image/*"
                onChange={handleFileChange}
                className="hidden"
              />

              {/* Action Buttons */}
              <div className="flex flex-wrap items-center justify-between gap-4 pt-2">
                <div className="flex items-center gap-2">
                  {!cameraActive && (
                    <button
                      type="button"
                      onClick={startCamera}
                      className="flex items-center gap-1.5 px-4 py-2.5 rounded-xl border border-slate-200 text-slate-700 hover:bg-slate-50 text-xs font-semibold transition-colors"
                    >
                      <Camera className="w-4 h-4 text-teal-600" />
                      <span>Use Webcam / Mobile Cam</span>
                    </button>
                  )}
                  {previewUrl && (
                    <span className="text-xs text-emerald-600 font-semibold flex items-center gap-1">
                      <CheckCircle2 className="w-3.5 h-3.5" />
                      Photo ready ({selectedFile?.name})
                    </span>
                  )}
                </div>

                <button
                  type="button"
                  disabled={!selectedFile || isProcessing}
                  onClick={() => executeScan()}
                  className="flex items-center gap-2 px-6 py-2.5 rounded-xl bg-[#20B8A6] hover:bg-[#189b8c] disabled:opacity-50 text-white text-xs font-bold shadow-md shadow-teal-500/20 transition-all hover:shadow"
                >
                  <Sparkles className="w-4 h-4" />
                  <span>Analyze Photo with Vision AI</span>
                  <ArrowRight className="w-4 h-4" />
                </button>
              </div>
            </div>

            {/* Packaging Quality Check Guidance */}
            <div className="med-card p-5 space-y-3">
              <h4 className="text-xs font-bold text-slate-900 uppercase tracking-wider flex items-center gap-2">
                <ShieldCheck className="w-4 h-4 text-teal-600" />
                Best Practices for Scanning Medicine Photos
              </h4>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 text-xs text-slate-600">
                <div className="p-3 rounded-xl bg-slate-50 border border-slate-100">
                  <p className="font-semibold text-slate-800">1. Good Illumination</p>
                  <p className="text-[11px] text-slate-500 mt-0.5">Avoid glare on metallic blister foil strips.</p>
                </div>
                <div className="p-3 rounded-xl bg-slate-50 border border-slate-100">
                  <p className="font-semibold text-slate-800">2. Include Edge Imprints</p>
                  <p className="text-[11px] text-slate-500 mt-0.5">Batch and Expiry are commonly embossed along the foil crimp.</p>
                </div>
                <div className="p-3 rounded-xl bg-slate-50 border border-slate-100">
                  <p className="font-semibold text-slate-800">3. Sharp Focus</p>
                  <p className="text-[11px] text-slate-500 mt-0.5">OpenCV blur filter checks for Laplacian sharpness &gt; 80.</p>
                </div>
              </div>
            </div>
          </div>

          {/* Academic Demo Packages Column (1 col) */}
          <div className="space-y-4">
            <div className="med-card p-6 space-y-4">
              <div className="flex items-center justify-between pb-3 border-b border-slate-100">
                <h3 className="text-sm font-bold text-slate-900 flex items-center gap-2">
                  <Sparkles className="w-4 h-4 text-teal-600" />
                  Instant Demo Scenarios
                </h3>
                <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-teal-50 text-teal-700 border border-teal-200">
                  1-Click Test
                </span>
              </div>
              <p className="text-xs text-slate-500">
                Click any preloaded scenario below to run the complete pipeline without taking your own photo:
              </p>

              <div className="space-y-3">
                {DEMO_PACKAGES.map((pkg) => (
                  <button
                    key={pkg.id}
                    type="button"
                    disabled={isProcessing}
                    onClick={() => executeScan(pkg.id)}
                    className="w-full text-left p-3.5 rounded-2xl border border-slate-200 hover:border-teal-400 bg-white hover:bg-teal-50/30 transition-all med-card-hover group"
                  >
                    <div className="flex items-center justify-between">
                      <span className="font-bold text-xs text-slate-900 group-hover:text-teal-700 transition-colors">
                        {pkg.name}
                      </span>
                      <span className={`text-[10px] font-bold px-2 py-0.5 rounded-full border ${pkg.tagColor}`}>
                        {pkg.status}
                      </span>
                    </div>
                    <p className="text-[11px] text-slate-500 mt-1 leading-relaxed">{pkg.desc}</p>
                    <div className="mt-2 flex items-center gap-1 text-[11px] text-teal-600 font-semibold group-hover:translate-x-1 transition-transform">
                      <span>Simulate scan</span>
                      <ArrowRight className="w-3 h-3" />
                    </div>
                  </button>
                ))}
              </div>
            </div>

            {/* Dynamic Catalog Ingestion Notice */}
            <div className="p-4 rounded-2xl bg-teal-50/70 border border-teal-200/80 text-xs text-teal-900 space-y-1">
              <p className="font-bold flex items-center gap-1.5 text-teal-900">
                <Sparkles className="w-3.5 h-3.5 text-teal-600" />
                Universal Medicine Recognition
              </p>
              <p className="text-[11px] text-teal-700 leading-relaxed">
                When you photograph ANY medicine (from anywhere in the world), MediCheck AI automatically catalogs its chemical composition and creates a clinical monograph in your database.
              </p>
            </div>
          </div>
        </div>
      </main>
    </div>
  );
}
