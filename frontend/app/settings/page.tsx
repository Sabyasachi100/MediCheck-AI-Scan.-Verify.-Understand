"use client";

import React, { useState } from "react";
import {
  Settings as SettingsIcon,
  User,
  Lock,
  Cpu,
  Bell,
  Save,
  CheckCircle2,
  AlertCircle,
  Shield,
  Key,
} from "lucide-react";
import { Header } from "@/components/Header";
import { useAuth } from "@/lib/auth-context";
import { api } from "@/lib/api";

export default function SettingsPage() {
  const { user, login } = useAuth();

  const [activeTab, setActiveTab] = useState<"profile" | "security" | "ai" | "ocr">("profile");

  // Password state
  const [currentPass, setCurrentPass] = useState("");
  const [newPass, setNewPass] = useState("");
  const [passSuccess, setPassSuccess] = useState(false);
  const [passError, setPassError] = useState<string | null>(null);

  // App Settings
  const [aiProvider, setAiProvider] = useState("gemini");
  const [geminiKey, setGeminiKey] = useState(() => {
    if (typeof window !== "undefined") {
      return localStorage.getItem("gemini_api_key") || "";
    }
    return "";
  });
  const [warningDays, setWarningDays] = useState(60);
  const [ocrEngine, setOcrEngine] = useState("auto");
  const [savedSettings, setSavedSettings] = useState(false);

  const handlePasswordSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setPassError(null);
    setPassSuccess(false);

    try {
      await api.auth.changePassword({
        current_password: currentPass,
        new_password: newPass,
      });
      setPassSuccess(true);
      setCurrentPass("");
      setNewPass("");
      setTimeout(() => setPassSuccess(false), 3000);
    } catch (err: any) {
      setPassError(err.message || "Failed to update password.");
    }
  };

  const handleSavePreferences = () => {
    setSavedSettings(true);
    setTimeout(() => setSavedSettings(false), 3000);
  };

  const switchAccount = async (role: "admin" | "user") => {
    try {
      if (role === "admin") {
        await login("admin@medicheck.ai", "Admin@123");
      } else {
        await login("demo@medicheck.ai", "Demo@123");
      }
    } catch (e) {
      console.error(e);
    }
  };

  return (
    <div className="flex flex-col min-h-screen">
      <Header
        title="Settings & System Configuration"
        subtitle="Manage user credentials, AI assistant providers, and OCR recognition thresholds."
        breadcrumbs={[{ label: "Settings" }]}
      />

      <main className="p-6 md:p-8 space-y-6 max-w-5xl mx-auto w-full">
        {/* Quick Demo Switcher Banner */}
        <div className="med-card p-4 bg-teal-50/50 border border-teal-200 flex flex-wrap items-center justify-between gap-3 text-xs">
          <div className="flex items-center gap-2 text-teal-950">
            <Shield className="w-4 h-4 text-teal-600 shrink-0" />
            <span>
              Currently signed in as: <strong className="text-teal-900">{user?.full_name || "Demo User"}</strong> ({user?.role?.toUpperCase()})
            </span>
          </div>
          <div className="flex items-center gap-2">
            <span className="text-[11px] text-slate-500">Fast Account Switch:</span>
            <button
              onClick={() => switchAccount("admin")}
              className={`px-3 py-1 rounded-lg font-semibold text-[11px] border transition-colors ${
                user?.role === "admin"
                  ? "bg-purple-600 text-white border-purple-600"
                  : "bg-white text-purple-700 border-purple-200 hover:bg-purple-50"
              }`}
            >
              Admin (Dr. Administrator)
            </button>
            <button
              onClick={() => switchAccount("user")}
              className={`px-3 py-1 rounded-lg font-semibold text-[11px] border transition-colors ${
                user?.role === "user"
                  ? "bg-teal-600 text-white border-teal-600"
                  : "bg-white text-teal-700 border-teal-200 hover:bg-teal-50"
              }`}
            >
              User (Demo Researcher)
            </button>
          </div>
        </div>

        {/* Tab Navigation */}
        <div className="flex items-center gap-2 p-1 bg-slate-200/60 rounded-2xl text-xs font-semibold w-fit">
          {[
            { id: "profile", label: "User Profile", icon: User },
            { id: "security", label: "Security & Password", icon: Lock },
            { id: "ai", label: "AI & RAG Assistant", icon: Cpu },
            { id: "ocr", label: "OCR & Packaging Rules", icon: SettingsIcon },
          ].map((tab) => {
            const Icon = tab.icon;
            return (
              <button
                key={tab.id}
                onClick={() => setActiveTab(tab.id as any)}
                className={`flex items-center gap-1.5 px-4 py-2 rounded-xl transition-all ${
                  activeTab === tab.id
                    ? "bg-white text-slate-900 shadow-sm"
                    : "text-slate-600 hover:text-slate-900"
                }`}
              >
                <Icon className="w-3.5 h-3.5" />
                <span>{tab.label}</span>
              </button>
            );
          })}
        </div>

        {/* TAB: PROFILE */}
        {activeTab === "profile" && (
          <div className="med-card p-6 space-y-6">
            <div>
              <h3 className="text-sm font-bold text-slate-900">User Identity & Access Level</h3>
              <p className="text-xs text-slate-500 mt-0.5">Account details associated with your scans</p>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs">
              <div>
                <label className="text-[11px] font-semibold text-slate-500 block mb-1">Full Name</label>
                <input
                  type="text"
                  disabled
                  value={user?.full_name || "Demo User"}
                  className="w-full px-3 py-2 rounded-xl border border-slate-200 bg-slate-50 text-slate-700 text-xs"
                />
              </div>
              <div>
                <label className="text-[11px] font-semibold text-slate-500 block mb-1">Email Address</label>
                <input
                  type="email"
                  disabled
                  value={user?.email || "demo@medicheck.ai"}
                  className="w-full px-3 py-2 rounded-xl border border-slate-200 bg-slate-50 text-slate-700 text-xs"
                />
              </div>
              <div>
                <label className="text-[11px] font-semibold text-slate-500 block mb-1">Role & Permissions</label>
                <span className="inline-block px-3 py-1.5 rounded-xl bg-teal-50 border border-teal-200 text-teal-800 font-bold text-xs uppercase">
                  {user?.role || "user"}
                </span>
              </div>
            </div>
          </div>
        )}

        {/* TAB: SECURITY */}
        {activeTab === "security" && (
          <div className="med-card p-6 space-y-6">
            <div>
              <h3 className="text-sm font-bold text-slate-900">Change Password</h3>
              <p className="text-xs text-slate-500 mt-0.5">Ensure your account uses a secure password</p>
            </div>

            {passSuccess && (
              <div className="p-3 rounded-xl bg-emerald-50 text-emerald-800 border border-emerald-200 text-xs flex items-center gap-2">
                <CheckCircle2 className="w-4 h-4 text-emerald-600" />
                <span>Password updated successfully!</span>
              </div>
            )}

            {passError && (
              <div className="p-3 rounded-xl bg-rose-50 text-rose-800 border border-rose-200 text-xs flex items-center gap-2">
                <AlertCircle className="w-4 h-4 text-rose-600" />
                <span>{passError}</span>
              </div>
            )}

            <form onSubmit={handlePasswordSubmit} className="space-y-4 max-w-md text-xs">
              <div>
                <label className="text-[11px] font-semibold text-slate-500 block mb-1">Current Password</label>
                <input
                  type="password"
                  required
                  value={currentPass}
                  onChange={(e) => setCurrentPass(e.target.value)}
                  placeholder="Enter current password"
                  className="w-full px-3 py-2 rounded-xl border border-slate-200 focus:outline-none focus:ring-2 focus:ring-teal-500/20 text-xs"
                />
              </div>
              <div>
                <label className="text-[11px] font-semibold text-slate-500 block mb-1">New Password</label>
                <input
                  type="password"
                  required
                  minLength={6}
                  value={newPass}
                  onChange={(e) => setNewPass(e.target.value)}
                  placeholder="Minimum 6 characters"
                  className="w-full px-3 py-2 rounded-xl border border-slate-200 focus:outline-none focus:ring-2 focus:ring-teal-500/20 text-xs"
                />
              </div>
              <button
                type="submit"
                className="px-4 py-2 rounded-xl bg-teal-500 hover:bg-teal-400 text-white font-semibold text-xs shadow"
              >
                Update Password
              </button>
            </form>
          </div>
        )}

        {/* TAB: AI & RAG */}
        {activeTab === "ai" && (
          <div className="med-card p-6 space-y-6">
            <div>
              <h3 className="text-sm font-bold text-slate-900">Multimodal AI Vision & LLM Configuration</h3>
              <p className="text-xs text-slate-500 mt-0.5">
                Configure Google Gemini 1.5 Flash Vision / OpenAI GPT-4o Multimodal pipeline or local offline computer vision
              </p>
            </div>

            <div className="space-y-4 max-w-lg text-xs">
              <div className="space-y-2">
                <label className="font-semibold text-slate-700 block">Google Gemini API Key (Vision & RAG)</label>
                <div className="flex gap-2">
                  <input
                    type="password"
                    placeholder="Enter your Gemini API key (e.g., AIzaSy...)"
                    value={geminiKey}
                    onChange={(e) => setGeminiKey(e.target.value)}
                    className="flex-1 px-3 py-2 rounded-xl border border-slate-200 focus:outline-none focus:ring-2 focus:ring-teal-500/20 text-xs"
                  />
                  <button
                    type="button"
                    onClick={() => {
                      if (typeof window !== "undefined") {
                        if (geminiKey.trim()) {
                          localStorage.setItem("gemini_api_key", geminiKey.trim());
                        } else {
                          localStorage.removeItem("gemini_api_key");
                        }
                        handleSavePreferences();
                      }
                    }}
                    className="px-4 py-2 rounded-xl bg-teal-500 hover:bg-teal-400 text-white font-semibold text-xs shadow flex items-center gap-1.5"
                  >
                    <Save className="w-3.5 h-3.5" />
                    <span>Save Key</span>
                  </button>
                </div>
                <p className="text-[11px] text-slate-400">
                  With a Gemini API key configured, MediCheck AI sends any uploaded medicine photo directly to Google Gemini Multimodal Vision to recognize any package and auto-catalog it.
                </p>
              </div>

              <div className="space-y-2 pt-2 border-t border-slate-100">
                <label className="font-semibold text-slate-700 block">Default LLM Provider</label>
                <select
                  value={aiProvider}
                  onChange={(e) => setAiProvider(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl border border-slate-200 bg-white text-xs focus:ring-2 focus:ring-teal-500/20"
                >
                  <option value="gemini">Google Gemini 1.5 Flash (Multimodal Vision & RAG)</option>
                  <option value="openai">OpenAI GPT-4o-mini (Vision & RAG)</option>
                  <option value="local">Local Intelligent Vision & Deterministic RAG (Zero API Key Needed — Offline)</option>
                </select>
                <p className="text-[11px] text-slate-400">
                  The local engine generates deterministic, pharmacopeially grounded responses directly from computer vision and the SQLite reference catalog.
                </p>
              </div>

              <div className="pt-2">
                <button
                  type="button"
                  onClick={handleSavePreferences}
                  className="flex items-center gap-1.5 px-4 py-2 rounded-xl bg-teal-500 text-white font-semibold text-xs shadow"
                >
                  <Save className="w-3.5 h-3.5" />
                  <span>Save AI Configuration</span>
                </button>
              </div>
            </div>
          </div>
        )}

        {/* TAB: OCR & PACKAGING RULES */}
        {activeTab === "ocr" && (
          <div className="med-card p-6 space-y-6">
            <div>
              <h3 className="text-sm font-bold text-slate-900">Packaging Compliance Rules & OCR Thresholds</h3>
              <p className="text-xs text-slate-500 mt-0.5">
                Tune statutory warning periods and computer vision preprocessing parameters
              </p>
            </div>

            <div className="space-y-4 max-w-lg text-xs">
              <div>
                <label className="font-semibold text-slate-700 block mb-1">
                  Expiry Warning Threshold (Days): <span className="text-teal-600 font-bold">{warningDays} days</span>
                </label>
                <input
                  type="range"
                  min={15}
                  max={180}
                  step={15}
                  value={warningDays}
                  onChange={(e) => setWarningDays(Number(e.target.value))}
                  className="w-full accent-teal-500"
                />
                <p className="text-[11px] text-slate-400 mt-1">
                  Medicines expiring within this window will be classified as <strong>Expiring Soon</strong>.
                </p>
              </div>

              <div className="pt-2">
                <label className="font-semibold text-slate-700 block mb-1">OCR Engine Pipeline</label>
                <select
                  value={ocrEngine}
                  onChange={(e) => setOcrEngine(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl border border-slate-200 bg-white text-xs"
                >
                  <option value="auto">Auto-detect (System Tesseract with intelligent fallback)</option>
                  <option value="tesseract">Tesseract Binary Direct</option>
                  <option value="fallback">Modular Heuristic / Demo Parser</option>
                </select>
              </div>

              <div className="pt-2">
                <button
                  type="button"
                  onClick={handleSavePreferences}
                  className="flex items-center gap-1.5 px-4 py-2 rounded-xl bg-teal-500 text-white font-semibold text-xs shadow"
                >
                  <Save className="w-3.5 h-3.5" />
                  <span>Save Recognition Settings</span>
                </button>
              </div>
            </div>
          </div>
        )}
      </main>
    </div>
  );
}
