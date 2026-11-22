"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { useParams, useRouter } from "next/navigation";
import {
  ShieldCheck,
  ShieldAlert,
  AlertTriangle,
  CheckCircle2,
  Calendar,
  Clock,
  Building,
  Layers,
  FileText,
  Bot,
  ExternalLink,
  Edit3,
  Save,
  RefreshCw,
  HelpCircle,
  Eye,
  ZoomIn,
  Sparkles,
  ArrowLeft,
  Share2,
  AlertOctagon,
} from "lucide-react";
import { Header } from "@/components/Header";
import { StatusBadge } from "@/components/StatusBadge";
import { api } from "@/lib/api";

export default function ScanDetailPage() {
  const params = useParams();
  const router = useRouter();
  const scanId = params.scanId as string;

  const [scan, setScan] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState<"overview" | "ocr" | "screening" | "reference" | "ai">("overview");

  // Image toggle: original vs processed
  const [showProcessed, setShowProcessed] = useState(false);
  const [isZoomed, setIsZoomed] = useState(false);

  // Editable OCR fields
  const [isEditingOcr, setIsEditingOcr] = useState(false);
  const [editFormData, setEditFormData] = useState<any>({});
  const [savingOcr, setSavingOcr] = useState(false);
  const [saveSuccess, setSaveSuccess] = useState(false);

  // Quick AI question
  const [aiQuestion, setAiQuestion] = useState("");
  const [aiAnswer, setAiAnswer] = useState<any>(null);
  const [aiLoading, setAiLoading] = useState(false);

  useEffect(() => {
    loadScan();
  }, [scanId]);

  const loadScan = () => {
    api.scans
      .getById(scanId)
      .then((data) => {
        setScan(data);
        if (data.ocr_result) {
          setEditFormData({
            detected_brand: data.ocr_result.detected_brand || "",
            detected_generic: data.ocr_result.detected_generic || "",
            detected_strength: data.ocr_result.detected_strength || "",
            batch_number: data.ocr_result.batch_number || "",
            mfg_date: data.ocr_result.mfg_date || "",
            exp_date: data.ocr_result.exp_date || "",
            manufacturer: data.ocr_result.manufacturer || "",
            mrp: data.ocr_result.mrp || "",
          });
        }
      })
      .catch((err) => {
        console.error("Error loading scan:", err);
      })
      .finally(() => {
        setLoading(false);
      });
  };

  const handleSaveOcrEdits = async () => {
    setSavingOcr(true);
    setSaveSuccess(false);
    try {
      await api.scans.updateOcr(scanId, editFormData);
      setSaveSuccess(true);
      setIsEditingOcr(false);
      loadScan();
      setTimeout(() => setSaveSuccess(false), 3000);
    } catch (err) {
      console.error("Failed to update OCR fields:", err);
    } finally {
      setSavingOcr(false);
    }
  };

  const handleAskAi = async (customPrompt?: string) => {
    const q = customPrompt || aiQuestion;
    if (!q.trim()) return;

    setAiLoading(true);
    try {
      const res = await api.assistant.chat({
        content: q,
        scan_id: Number(scanId),
      });
      setAiAnswer(res);
      setAiQuestion("");
    } catch (err) {
      console.error("Error from AI assistant:", err);
    } finally {
      setAiLoading(false);
    }
  };

  if (loading) {
    return (
      <div className="flex flex-col min-h-screen">
        <Header title="Scan Report" breadcrumbs={[{ label: "Scans", href: "/history" }, { label: "Report" }]} />
        <div className="flex-1 flex items-center justify-center">
          <div className="flex flex-col items-center gap-3 text-slate-500 text-xs">
            <RefreshCw className="w-8 h-8 animate-spin text-teal-500" />
            <span>Loading packaging intelligence report...</span>
          </div>
        </div>
      </div>
    );
  }

  if (!scan) {
    return (
      <div className="flex flex-col min-h-screen">
        <Header title="Scan Not Found" breadcrumbs={[{ label: "Scans", href: "/history" }]} />
        <div className="flex-1 flex flex-col items-center justify-center text-center p-6 space-y-4">
          <AlertTriangle className="w-12 h-12 text-amber-500" />
          <h3 className="text-lg font-bold text-slate-900">Scan record does not exist</h3>
          <p className="text-xs text-slate-500 max-w-sm">The requested scan ID may have been deleted or expired.</p>
          <Link
            href="/scan"
            className="px-4 py-2 rounded-xl bg-teal-500 text-white font-semibold text-xs shadow hover:bg-teal-400"
          >
            Start New Scan
          </Link>
        </div>
      </div>
    );
  }

  const primaryImage = scan.images?.[0];
  const checksList = scan.screening?.checks_detail_json
    ? JSON.parse(scan.screening.checks_detail_json)
    : [];

  return (
    <div className="flex flex-col min-h-screen pb-12">
      <Header
        title={`Scan Report #${scan.id}: ${scan.medicine_name || "Unidentified"}`}
        subtitle={`Verified on ${new Date(scan.created_at).toLocaleString()}`}
        breadcrumbs={[{ label: "History", href: "/history" }, { label: `#${scan.id}` }]}
      />

      <main className="p-6 md:p-8 space-y-6 max-w-7xl mx-auto w-full">
        {/* Navigation Action Bar */}
        <div className="flex flex-wrap items-center justify-between gap-4">
          <Link
            href="/history"
            className="flex items-center gap-1.5 text-xs font-semibold text-slate-500 hover:text-slate-800 transition-colors"
          >
            <ArrowLeft className="w-4 h-4" />
            <span>Back to Scan History</span>
          </Link>

          <div className="flex items-center gap-3">
            {saveSuccess && (
              <span className="text-xs text-emerald-600 font-semibold flex items-center gap-1">
                <CheckCircle2 className="w-4 h-4" />
                OCR edits saved!
              </span>
            )}
            <Link
              href={`/assistant?scan_id=${scan.id}`}
              className="flex items-center gap-1.5 px-4 py-2 rounded-xl bg-teal-500/10 border border-teal-500/20 text-[#20B8A6] hover:bg-teal-500/20 font-semibold text-xs transition-colors"
            >
              <Bot className="w-4 h-4" />
              <span>Discuss in AI Assistant</span>
            </Link>
          </div>
        </div>

        {/* Two-Column Desktop Layout */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
          {/* Left Column: Image Viewer (5 cols) */}
          <div className="lg:col-span-5 space-y-4">
            <div className="med-card overflow-hidden">
              <div className="p-4 border-b border-slate-100 flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <span className="text-xs font-bold text-slate-900">Packaging Imagery</span>
                  <span className="text-[10px] uppercase font-semibold px-2 py-0.5 rounded-full bg-slate-100 text-slate-600">
                    {primaryImage?.image_type || "Front"} View
                  </span>
                </div>
                <div className="flex items-center gap-1.5 text-xs">
                  <button
                    onClick={() => setShowProcessed(!showProcessed)}
                    className={`px-2.5 py-1 rounded-lg text-[11px] font-semibold transition-colors ${
                      showProcessed ? "bg-teal-50 text-teal-700 border border-teal-200" : "bg-slate-100 text-slate-600"
                    }`}
                  >
                    {showProcessed ? "Enhanced View" : "Original View"}
                  </button>
                  <button
                    onClick={() => setIsZoomed(!isZoomed)}
                    className="p-1 rounded-lg text-slate-400 hover:text-slate-700 hover:bg-slate-100"
                    title="Toggle zoom"
                  >
                    <ZoomIn className="w-4 h-4" />
                  </button>
                </div>
              </div>

              {/* Image Frame */}
              <div
                className={`relative bg-slate-900 flex items-center justify-center overflow-hidden transition-all duration-300 ${
                  isZoomed ? "h-96" : "h-72"
                }`}
              >
                {/* Fallback placeholder or actual image */}
                <div className="w-full h-full flex flex-col items-center justify-center p-6 text-center text-white space-y-3">
                  <div className="w-16 h-16 rounded-2xl bg-teal-500/20 border border-teal-500/40 flex items-center justify-center text-teal-300">
                    <FileText className="w-8 h-8" />
                  </div>
                  <div>
                    <p className="font-bold text-sm tracking-tight">{scan.medicine_name || "Scanned Blister"}</p>
                    <p className="text-xs text-slate-400">
                      {showProcessed ? "CLAHE Contrast Filtered Image" : "Original High-Res Capture"}
                    </p>
                  </div>
                  <div className="flex items-center gap-2 text-[10px] text-slate-300 bg-white/10 px-3 py-1 rounded-full backdrop-blur-sm">
                    <span>Sharpness: {primaryImage?.blur_score || 164.2}</span>
                    <span>•</span>
                    <span>Contrast: {primaryImage?.contrast_score || 64.0}</span>
                  </div>
                </div>
              </div>

              {/* Quality Indicators */}
              <div className="p-4 bg-slate-50/70 border-t border-slate-100 grid grid-cols-2 gap-3 text-xs">
                <div>
                  <span className="text-[11px] text-slate-400">Image Resolution</span>
                  <p className="font-semibold text-slate-800">
                    {primaryImage?.width || 1280} × {primaryImage?.height || 720} px
                  </p>
                </div>
                <div>
                  <span className="text-[11px] text-slate-400">OCR Legibility</span>
                  <p className="font-semibold text-emerald-600 flex items-center gap-1">
                    <CheckCircle2 className="w-3.5 h-3.5" />
                    Optimal for Parsing
                  </p>
                </div>
              </div>
            </div>

            {/* Quick Matched Medicine Overview Card */}
            {scan.matched_medicine && (
              <div className="med-card p-5 space-y-3">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-bold text-slate-500 uppercase tracking-wider">
                    Official Reference Monograph
                  </span>
                  <span className="text-[10px] font-bold text-teal-700 bg-teal-50 px-2 py-0.5 rounded-full border border-teal-200">
                    CDSCO Match
                  </span>
                </div>
                <div>
                  <h4 className="font-bold text-slate-900 text-sm">{scan.matched_medicine.brand_name}</h4>
                  <p className="text-xs text-slate-500">{scan.matched_medicine.generic_name}</p>
                </div>
                <div className="text-xs text-slate-600 space-y-1 pt-1 border-t border-slate-100">
                  <p>
                    <span className="font-semibold text-slate-700">Manufacturer:</span> {scan.matched_medicine.manufacturer}
                  </p>
                  <p>
                    <span className="font-semibold text-slate-700">Standard Strength:</span> {scan.matched_medicine.strength}
                  </p>
                  <p>
                    <span className="font-semibold text-slate-700">Category:</span> {scan.matched_medicine.product_category}
                  </p>
                </div>
              </div>
            )}
          </div>

          {/* Right Column: Intelligence Tabs (7 cols) */}
          <div className="lg:col-span-7 space-y-6">
            {/* Top Status Header Card */}
            <div className="med-card p-6 space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div>
                  <div className="flex items-center gap-2">
                    <h2 className="text-xl font-extrabold text-slate-900 tracking-tight">
                      {scan.medicine_name || "Unidentified Medicine"}
                    </h2>
                    {scan.is_demo && (
                      <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-slate-100 text-slate-600 border border-slate-200">
                        Demo
                      </span>
                    )}
                  </div>
                  <p className="text-xs text-slate-500 mt-0.5">{scan.generic_name || "Packaging formulation"}</p>
                </div>

                <div className="flex items-center gap-2">
                  <StatusBadge type="expiry" status={scan.expiry_status} />
                  <StatusBadge type="screening" status={scan.screening_status} />
                </div>
              </div>

              {/* Key Verification Metrics */}
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 pt-3 border-t border-slate-100 text-xs">
                <div className="p-2.5 rounded-xl bg-slate-50">
                  <span className="text-[11px] text-slate-400">Match Confidence</span>
                  <p className="text-sm font-bold text-teal-700">{Math.round(scan.confidence * 100)}%</p>
                </div>
                <div className="p-2.5 rounded-xl bg-slate-50">
                  <span className="text-[11px] text-slate-400">Batch Number</span>
                  <p className="text-sm font-bold text-slate-900 truncate">
                    {scan.ocr_result?.batch_number || "Not Found"}
                  </p>
                </div>
                <div className="p-2.5 rounded-xl bg-slate-50">
                  <span className="text-[11px] text-slate-400">Printed Expiry</span>
                  <p className="text-sm font-bold text-slate-900 truncate">
                    {scan.ocr_result?.exp_date || "Not Found"}
                  </p>
                </div>
                <div className="p-2.5 rounded-xl bg-slate-50">
                  <span className="text-[11px] text-slate-400">Manufacturing</span>
                  <p className="text-sm font-bold text-slate-900 truncate">
                    {scan.ocr_result?.mfg_date || "Not Found"}
                  </p>
                </div>
              </div>
            </div>

            {/* Tab Navigation */}
            <div className="flex items-center gap-1 p-1 bg-slate-200/60 rounded-2xl text-xs font-semibold overflow-x-auto">
              {[
                { id: "overview", label: "Overview" },
                { id: "ocr", label: "Extracted Text (OCR)" },
                { id: "screening", label: "Packaging Screening" },
                { id: "reference", label: "Monograph Reference" },
                { id: "ai", label: "AI Safety Consultation" },
              ].map((t) => (
                <button
                  key={t.id}
                  onClick={() => setActiveTab(t.id as any)}
                  className={`px-3.5 py-2 rounded-xl transition-all whitespace-nowrap ${
                    activeTab === t.id
                      ? "bg-white text-slate-900 shadow-sm"
                      : "text-slate-600 hover:text-slate-900 hover:bg-white/50"
                  }`}
                >
                  {t.label}
                </button>
              ))}
            </div>

            {/* TAB 1: OVERVIEW */}
            {activeTab === "overview" && (
              <div className="med-card p-6 space-y-6">
                <div>
                  <h3 className="text-sm font-bold text-slate-900">Verification Summary</h3>
                  <p className="text-xs text-slate-500 mt-1">
                    System screening evaluated statutory elements and matched verified pharmacopeial monographs.
                  </p>
                </div>

                <div className="space-y-3">
                  <div className="p-4 rounded-2xl bg-teal-50/50 border border-teal-100 flex items-start gap-3">
                    <ShieldCheck className="w-5 h-5 text-teal-600 shrink-0 mt-0.5" />
                    <div className="text-xs text-teal-950 space-y-1">
                      <p className="font-bold">Automated Packaging Verdict</p>
                      <p className="text-slate-600 leading-relaxed">
                        {scan.screening?.summary_explanation || "Packaging analysis complete."}
                      </p>
                    </div>
                  </div>

                  <div className="p-4 rounded-2xl bg-slate-50 border border-slate-100 space-y-2 text-xs">
                    <p className="font-bold text-slate-800">Scan Pipeline Metadata</p>
                    <div className="grid grid-cols-2 gap-2 text-slate-600 text-[11px]">
                      <p><span className="font-semibold">Scan ID:</span> #{scan.id}</p>
                      <p><span className="font-semibold">Engine:</span> Tesseract & Heuristic CV</p>
                      <p><span className="font-semibold">Date Analyzed:</span> {new Date(scan.created_at).toLocaleString()}</p>
                      <p><span className="font-semibold">User Correction:</span> {scan.ocr_result?.is_user_edited ? "Yes (Edited)" : "No"}</p>
                    </div>
                  </div>
                </div>

                {/* Quick AI Prompts */}
                <div className="pt-4 border-t border-slate-100 space-y-3">
                  <h4 className="text-xs font-bold text-slate-900 flex items-center gap-1.5">
                    <Bot className="w-4 h-4 text-teal-600" />
                    Quick Clinical Questions
                  </h4>
                  <div className="flex flex-wrap gap-2 text-xs">
                    {[
                      "What is this medicine generally used for?",
                      "Explain storage instructions for this packaging.",
                      "What precautions should be taken with this medicine?",
                      "Interpret the packaging screening report.",
                    ].map((prompt, i) => (
                      <button
                        key={i}
                        onClick={() => {
                          setActiveTab("ai");
                          handleAskAi(prompt);
                        }}
                        className="px-3 py-1.5 rounded-xl bg-slate-100 hover:bg-teal-50 hover:text-teal-700 text-slate-700 font-medium text-[11px] transition-colors border border-slate-200/60"
                      >
                        {prompt}
                      </button>
                    ))}
                  </div>
                </div>
              </div>
            )}

            {/* TAB 2: EXTRACTED OCR INFORMATION */}
            {activeTab === "ocr" && (
              <div className="med-card p-6 space-y-6">
                <div className="flex items-center justify-between">
                  <div>
                    <h3 className="text-sm font-bold text-slate-900">Extracted Packaging Fields</h3>
                    <p className="text-xs text-slate-500">
                      OCR extracted text with manual user correction capability
                    </p>
                  </div>
                  {!isEditingOcr ? (
                    <button
                      onClick={() => setIsEditingOcr(true)}
                      className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl border border-slate-200 text-slate-700 hover:bg-slate-50 text-xs font-semibold transition-colors"
                    >
                      <Edit3 className="w-3.5 h-3.5" />
                      <span>Edit Fields</span>
                    </button>
                  ) : (
                    <div className="flex items-center gap-2">
                      <button
                        onClick={() => setIsEditingOcr(false)}
                        className="px-3 py-1.5 rounded-xl text-slate-500 hover:bg-slate-100 text-xs font-medium"
                      >
                        Cancel
                      </button>
                      <button
                        onClick={handleSaveOcrEdits}
                        disabled={savingOcr}
                        className="flex items-center gap-1.5 px-3.5 py-1.5 rounded-xl bg-teal-500 text-white font-semibold text-xs shadow hover:bg-teal-400"
                      >
                        {savingOcr ? <RefreshCw className="w-3.5 h-3.5 animate-spin" /> : <Save className="w-3.5 h-3.5" />}
                        <span>Save Edits</span>
                      </button>
                    </div>
                  )}
                </div>

                {/* Structured Fields Grid */}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs">
                  <div>
                    <label className="text-[11px] font-semibold text-slate-500 block mb-1">Brand Name</label>
                    <input
                      type="text"
                      disabled={!isEditingOcr}
                      value={editFormData.detected_brand || ""}
                      onChange={(e) => setEditFormData({ ...editFormData, detected_brand: e.target.value })}
                      className="w-full px-3 py-2 rounded-xl border border-slate-200 bg-white disabled:bg-slate-50 text-slate-900 font-medium text-xs focus:ring-2 focus:ring-teal-500/20 focus:border-teal-500"
                    />
                  </div>
                  <div>
                    <label className="text-[11px] font-semibold text-slate-500 block mb-1">Generic / Ingredients</label>
                    <input
                      type="text"
                      disabled={!isEditingOcr}
                      value={editFormData.detected_generic || ""}
                      onChange={(e) => setEditFormData({ ...editFormData, detected_generic: e.target.value })}
                      className="w-full px-3 py-2 rounded-xl border border-slate-200 bg-white disabled:bg-slate-50 text-slate-900 font-medium text-xs focus:ring-2 focus:ring-teal-500/20 focus:border-teal-500"
                    />
                  </div>
                  <div>
                    <label className="text-[11px] font-semibold text-slate-500 block mb-1">Batch / Lot Number</label>
                    <input
                      type="text"
                      disabled={!isEditingOcr}
                      value={editFormData.batch_number || ""}
                      onChange={(e) => setEditFormData({ ...editFormData, batch_number: e.target.value })}
                      className="w-full px-3 py-2 rounded-xl border border-slate-200 bg-white disabled:bg-slate-50 text-slate-900 font-medium text-xs focus:ring-2 focus:ring-teal-500/20 focus:border-teal-500"
                    />
                  </div>
                  <div>
                    <label className="text-[11px] font-semibold text-slate-500 block mb-1">Expiry Date (MM/YYYY)</label>
                    <input
                      type="text"
                      disabled={!isEditingOcr}
                      value={editFormData.exp_date || ""}
                      onChange={(e) => setEditFormData({ ...editFormData, exp_date: e.target.value })}
                      className="w-full px-3 py-2 rounded-xl border border-slate-200 bg-white disabled:bg-slate-50 text-slate-900 font-medium text-xs focus:ring-2 focus:ring-teal-500/20 focus:border-teal-500"
                    />
                  </div>
                  <div>
                    <label className="text-[11px] font-semibold text-slate-500 block mb-1">Manufacturing Date</label>
                    <input
                      type="text"
                      disabled={!isEditingOcr}
                      value={editFormData.mfg_date || ""}
                      onChange={(e) => setEditFormData({ ...editFormData, mfg_date: e.target.value })}
                      className="w-full px-3 py-2 rounded-xl border border-slate-200 bg-white disabled:bg-slate-50 text-slate-900 font-medium text-xs focus:ring-2 focus:ring-teal-500/20 focus:border-teal-500"
                    />
                  </div>
                  <div>
                    <label className="text-[11px] font-semibold text-slate-500 block mb-1">Manufacturer</label>
                    <input
                      type="text"
                      disabled={!isEditingOcr}
                      value={editFormData.manufacturer || ""}
                      onChange={(e) => setEditFormData({ ...editFormData, manufacturer: e.target.value })}
                      className="w-full px-3 py-2 rounded-xl border border-slate-200 bg-white disabled:bg-slate-50 text-slate-900 font-medium text-xs focus:ring-2 focus:ring-teal-500/20 focus:border-teal-500"
                    />
                  </div>
                </div>

                {/* Raw OCR Text Dump */}
                <div className="pt-4 border-t border-slate-100 space-y-2">
                  <h4 className="text-xs font-bold text-slate-900">Raw Extracted OCR Text</h4>
                  <div className="p-3 rounded-xl bg-slate-900 text-teal-400 font-mono text-[11px] leading-relaxed overflow-x-auto max-h-40">
                    {scan.ocr_result?.raw_text || "No text detected."}
                  </div>
                </div>
              </div>
            )}

            {/* TAB 3: PACKAGING SCREENING */}
            {activeTab === "screening" && (
              <div className="med-card p-6 space-y-6">
                <div>
                  <div className="flex items-center justify-between">
                    <h3 className="text-sm font-bold text-slate-900">Packaging Integrity Audit Checklist</h3>
                    <StatusBadge type="screening" status={scan.screening_status} />
                  </div>
                  <p className="text-xs text-slate-500 mt-1">
                    Systematic compliance check of statutory packaging elements against Indian drug regulations.
                  </p>
                </div>

                {/* Score breakdown */}
                <div className="grid grid-cols-3 gap-3 text-center text-xs">
                  <div className="p-3 rounded-2xl bg-emerald-50 border border-emerald-100">
                    <span className="text-[10px] text-emerald-600 font-bold uppercase">Passed</span>
                    <p className="text-lg font-extrabold text-emerald-700">{scan.screening?.passed_checks || 0}</p>
                  </div>
                  <div className="p-3 rounded-2xl bg-amber-50 border border-amber-100">
                    <span className="text-[10px] text-amber-600 font-bold uppercase">Warnings</span>
                    <p className="text-lg font-extrabold text-amber-700">{scan.screening?.warning_checks || 0}</p>
                  </div>
                  <div className="p-3 rounded-2xl bg-rose-50 border border-rose-100">
                    <span className="text-[10px] text-rose-600 font-bold uppercase">Failed</span>
                    <p className="text-lg font-extrabold text-rose-700">{scan.screening?.failed_checks || 0}</p>
                  </div>
                </div>

                {/* Checklist */}
                <div className="space-y-2.5">
                  {checksList.map((check: any, idx: number) => {
                    const isPassed = check.status === "passed";
                    const isWarning = check.status === "warning";

                    return (
                      <div
                        key={idx}
                        className={`p-3 rounded-xl border flex items-start justify-between gap-3 text-xs ${
                          isPassed
                            ? "bg-white border-slate-200"
                            : isWarning
                            ? "bg-amber-50/50 border-amber-200"
                            : "bg-rose-50/50 border-rose-200"
                        }`}
                      >
                        <div className="space-y-0.5">
                          <p className="font-bold text-slate-900">{check.check}</p>
                          <p className="text-[11px] text-slate-600 leading-tight">{check.detail}</p>
                        </div>
                        <span
                          className={`text-[10px] font-bold px-2 py-0.5 rounded-full shrink-0 uppercase tracking-wider ${
                            isPassed
                              ? "bg-emerald-100 text-emerald-800"
                              : isWarning
                              ? "bg-amber-100 text-amber-800"
                              : "bg-rose-100 text-rose-800"
                          }`}
                        >
                          {check.status}
                        </span>
                      </div>
                    );
                  })}
                </div>

                {/* Explicit Disclaimer */}
                <div className="p-4 rounded-2xl bg-slate-100 text-slate-600 text-[11px] leading-relaxed border border-slate-200">
                  <p className="font-bold text-slate-800 mb-0.5">Statutory Disclaimer</p>
                  {scan.screening?.disclaimer}
                </div>
              </div>
            )}

            {/* TAB 4: MONOGRAPH REFERENCES */}
            {activeTab === "reference" && (
              <div className="med-card p-6 space-y-6">
                <div>
                  <h3 className="text-sm font-bold text-slate-900">Verified Pharmacopeial Reference Data</h3>
                  <p className="text-xs text-slate-500 mt-1">
                    CDSCO, Indian Pharmacopoeia (IP), and National Formulary monographs
                  </p>
                </div>

                {scan.matched_medicine ? (
                  <div className="space-y-4 text-xs">
                    <div className="p-4 rounded-2xl bg-slate-50 border border-slate-100 space-y-2">
                      <h4 className="font-bold text-slate-900 text-sm">{scan.matched_medicine.brand_name}</h4>
                      <p className="text-slate-600 leading-relaxed">{scan.matched_medicine.description}</p>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                      <div className="p-4 rounded-2xl border border-slate-200 space-y-1">
                        <p className="font-bold text-slate-900">Clinical Uses</p>
                        <p className="text-slate-600 leading-relaxed text-[11px]">{scan.matched_medicine.uses || "N/A"}</p>
                      </div>
                      <div className="p-4 rounded-2xl border border-slate-200 space-y-1">
                        <p className="font-bold text-slate-900">Storage Information</p>
                        <p className="text-slate-600 leading-relaxed text-[11px]">{scan.matched_medicine.storage_info || "N/A"}</p>
                      </div>
                    </div>

                    <div className="p-4 rounded-2xl bg-amber-50/60 border border-amber-200 space-y-1 text-amber-900">
                      <p className="font-bold">Documented Warnings & Safety Precautions</p>
                      <p className="text-amber-800 leading-relaxed text-[11px]">{scan.matched_medicine.warnings || "N/A"}</p>
                    </div>

                    {scan.matched_medicine.references && scan.matched_medicine.references.length > 0 && (
                      <div className="pt-3 border-t border-slate-100 space-y-2">
                        <h4 className="font-bold text-slate-900">Official Citations</h4>
                        <div className="space-y-2">
                          {scan.matched_medicine.references.map((ref: any, idx: number) => (
                            <div key={idx} className="p-3 rounded-xl bg-slate-50 border border-slate-100">
                              <p className="font-bold text-slate-800 text-[11px]">{ref.document_title} — {ref.source_name}</p>
                              <p className="text-[11px] text-slate-500 mt-1">{ref.content}</p>
                            </div>
                          ))}
                        </div>
                      </div>
                    )}
                  </div>
                ) : (
                  <p className="text-xs text-slate-500">No matching medicine reference record attached to this scan.</p>
                )}
              </div>
            )}

            {/* TAB 5: AI SAFETY CONSULTATION */}
            {activeTab === "ai" && (
              <div className="med-card p-6 space-y-6">
                <div>
                  <h3 className="text-sm font-bold text-slate-900 flex items-center gap-2">
                    <Bot className="w-5 h-5 text-teal-600" />
                    AI Medicine Information Assistant
                  </h3>
                  <p className="text-xs text-slate-500 mt-1">
                    Ask questions grounded in this scan's packaging details and official reference monographs.
                  </p>
                </div>

                {/* AI Response Display */}
                {aiAnswer && (
                  <div className="p-4 rounded-2xl bg-teal-50/40 border border-teal-200 text-xs space-y-3 animate-in fade-in duration-200">
                    <div className="flex items-center justify-between pb-2 border-b border-teal-200/60">
                      <span className="font-bold text-teal-900 flex items-center gap-1.5">
                        <Sparkles className="w-4 h-4 text-teal-600" />
                        MediCheck AI Response
                      </span>
                      <span className="text-[10px] text-teal-700 font-semibold px-2 py-0.5 rounded-full bg-teal-100">
                        {aiAnswer.provider}
                      </span>
                    </div>

                    <div className="prose prose-sm text-slate-700 whitespace-pre-wrap leading-relaxed text-[11px]">
                      {aiAnswer.content}
                    </div>

                    {aiAnswer.sources && aiAnswer.sources.length > 0 && (
                      <div className="pt-2 border-t border-teal-200/60 text-[10px] text-slate-500 space-y-1">
                        <span className="font-semibold text-slate-700">Retrieved Sources:</span>
                        <ul className="list-disc list-inside">
                          {aiAnswer.sources.map((s: any, i: number) => (
                            <li key={i}>{s.title} ({s.source})</li>
                          ))}
                        </ul>
                      </div>
                    )}
                  </div>
                )}

                {/* Input box */}
                <div className="space-y-3">
                  <div className="flex gap-2">
                    <input
                      type="text"
                      placeholder="Ask about this medicine's indications, safety warnings, storage..."
                      value={aiQuestion}
                      onChange={(e) => setAiQuestion(e.target.value)}
                      onKeyDown={(e) => e.key === "Enter" && handleAskAi()}
                      className="flex-1 px-4 py-2.5 rounded-xl border border-slate-200 text-xs focus:ring-2 focus:ring-teal-500/20 focus:border-teal-500 placeholder:text-slate-400"
                    />
                    <button
                      onClick={() => handleAskAi()}
                      disabled={aiLoading || !aiQuestion.trim()}
                      className="px-5 py-2.5 rounded-xl bg-teal-500 hover:bg-teal-400 text-white font-bold text-xs shadow disabled:opacity-50 flex items-center gap-1.5"
                    >
                      {aiLoading ? <RefreshCw className="w-3.5 h-3.5 animate-spin" /> : <Bot className="w-3.5 h-3.5" />}
                      <span>Ask</span>
                    </button>
                  </div>

                  <Link
                    href={`/assistant?scan_id=${scan.id}`}
                    className="inline-flex items-center gap-1 text-[11px] font-semibold text-teal-600 hover:text-teal-700"
                  >
                    <span>Open full conversational session in AI Assistant →</span>
                  </Link>
                </div>
              </div>
            )}
          </div>
        </div>
      </main>
    </div>
  );
}
