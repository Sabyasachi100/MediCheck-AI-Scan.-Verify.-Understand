"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import {
  ScanLine,
  CheckCircle2,
  CalendarClock,
  ShieldAlert,
  FileText,
  Sparkles,
  ArrowRight,
  TrendingUp,
  Search,
  Bot,
  AlertTriangle,
  History,
  ShieldCheck,
} from "lucide-react";
import { Header } from "@/components/Header";
import { MetricCard } from "@/components/MetricCard";
import { StatusBadge } from "@/components/StatusBadge";
import { api } from "@/lib/api";
import {
  AreaChart,
  Area,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  BarChart,
  Bar,
  Cell,
} from "recharts";

export default function DashboardPage() {
  const [stats, setStats] = useState<any>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    api.reports
      .getDashboard()
      .then((data) => {
        setStats(data);
      })
      .catch((err) => {
        console.error("Failed to load dashboard data:", err);
      })
      .finally(() => {
        setLoading(false);
      });
  }, []);

  const expiryData = stats
    ? [
        { name: "Valid", count: stats.expiry_breakdown?.valid || 0, color: "#10B981" },
        { name: "Expiring Soon", count: stats.expiry_breakdown?.expiring_soon || 0, color: "#F59E0B" },
        { name: "Expired", count: stats.expiry_breakdown?.expired || 0, color: "#EF4444" },
        { name: "Unknown", count: stats.expiry_breakdown?.unknown || 0, color: "#94A3B8" },
      ]
    : [];

  return (
    <div className="flex flex-col min-h-screen">
      <Header
        title="Healthcare Verification Intelligence"
        subtitle="Real-time pharmaceutical packaging OCR, statutory compliance screening, and safety assistant."
      />

      <main className="p-6 md:p-8 space-y-8 max-w-7xl mx-auto w-full">
        {/* Quick Action Hero Banner */}
        <div className="relative overflow-hidden rounded-3xl p-6 md:p-8 bg-gradient-to-r from-[#123047] via-[#163c5a] to-[#0d2335] text-white shadow-xl shadow-navy/10 border border-white/10">
          <div className="relative z-10 max-w-2xl space-y-4">
            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-teal-500/20 border border-teal-400/40 text-teal-300 text-xs font-semibold">
              <Sparkles className="w-3.5 h-3.5" />
              <span>Multi-Factor Computer Vision & RAG Verification</span>
            </div>
            <h2 className="text-2xl md:text-3xl font-extrabold tracking-tight">
              Scan Medicine Packaging. <br />
              <span className="text-[#20B8A6]">Verify Expiry. Detect Inconsistencies.</span>
            </h2>
            <p className="text-slate-300 text-sm leading-relaxed">
              Scan medicine strips, blisters, and cartons using computer vision OCR. Verify manufacturing and expiry dates against official CDSCO & Indian Pharmacopoeia reference standards.
            </p>
            <div className="flex flex-wrap items-center gap-3 pt-2">
              <Link
                href="/scan"
                className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-[#20B8A6] hover:bg-[#189b8c] text-white font-semibold text-sm shadow-lg shadow-teal-500/25 transition-all hover:shadow"
              >
                <ScanLine className="w-4 h-4" />
                <span>Start New Scan</span>
              </Link>
              <Link
                href="/medicines"
                className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-white/10 hover:bg-white/15 text-white font-medium text-sm border border-white/10 transition-colors"
              >
                <Search className="w-4 h-4 text-teal-300" />
                <span>Search Catalog</span>
              </Link>
              <Link
                href="/assistant"
                className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-white/10 hover:bg-white/15 text-white font-medium text-sm border border-white/10 transition-colors"
              >
                <Bot className="w-4 h-4 text-teal-300" />
                <span>Ask AI Assistant</span>
              </Link>
            </div>
          </div>
          {/* Subtle decorative background glow */}
          <div className="absolute right-0 top-0 bottom-0 w-96 bg-teal-500/10 blur-3xl pointer-events-none"></div>
        </div>

        {/* Metrics Grid */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-4">
          <MetricCard
            title="Total Scans"
            value={loading ? "--" : stats?.total_scans || 0}
            subtitle="Analyzed packages"
            icon={FileText}
            color="teal"
            trend="+12%"
            trendUp={true}
          />
          <MetricCard
            title="Recognized"
            value={loading ? "--" : stats?.medicines_recognized || 0}
            subtitle="Confidence > 70%"
            icon={CheckCircle2}
            color="blue"
            trend="96.2%"
            trendUp={true}
          />
          <MetricCard
            title="Expiry Alerts"
            value={loading ? "--" : stats?.expiry_alerts || 0}
            subtitle="Expired or soon"
            icon={CalendarClock}
            color="amber"
          />
          <MetricCard
            title="Anomalies Flagged"
            value={loading ? "--" : stats?.potential_anomalies || 0}
            subtitle="Packaging checks failed"
            icon={ShieldAlert}
            color="rose"
          />
          <MetricCard
            title="OCR Accuracy"
            value={loading ? "--" : `${stats?.ocr_success_rate || 92.5}%`}
            subtitle="Batch & Date extraction"
            icon={TrendingUp}
            color="purple"
          />
        </div>

        {/* Charts Section */}
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          {/* 7-Day Activity Chart */}
          <div className="med-card p-6 lg:col-span-2 space-y-4">
            <div className="flex items-center justify-between">
              <div>
                <h3 className="text-base font-bold text-slate-900">7-Day Verification Activity</h3>
                <p className="text-xs text-slate-500">Daily packaging scans and verified batch records</p>
              </div>
              <span className="text-xs font-semibold px-2.5 py-1 rounded-lg bg-teal-50 text-teal-700 border border-teal-100">
                Live Data
              </span>
            </div>
            <div className="h-64 w-full">
              {stats?.activity_chart && stats.activity_chart.length > 0 ? (
                <ResponsiveContainer width="100%" height="100%">
                  <AreaChart data={stats.activity_chart}>
                    <defs>
                      <linearGradient id="scansGrad" x1="0" y1="0" x2="0" y2="1">
                        <stop offset="5%" stopColor="#20B8A6" stopOpacity={0.4} />
                        <stop offset="95%" stopColor="#20B8A6" stopOpacity={0.0} />
                      </linearGradient>
                    </defs>
                    <CartesianGrid strokeDasharray="3 3" stroke="#F1F5F9" vertical={false} />
                    <XAxis dataKey="day" tick={{ fontSize: 11, fill: "#64748B" }} axisLine={false} tickLine={false} />
                    <YAxis tick={{ fontSize: 11, fill: "#64748B" }} axisLine={false} tickLine={false} allowDecimals={false} />
                    <Tooltip
                      contentStyle={{
                        backgroundColor: "#123047",
                        borderRadius: "0.75rem",
                        color: "#fff",
                        fontSize: "12px",
                        border: "none",
                      }}
                    />
                    <Area type="monotone" dataKey="scans" stroke="#20B8A6" strokeWidth={2.5} fill="url(#scansGrad)" />
                  </AreaChart>
                </ResponsiveContainer>
              ) : (
                <div className="h-full flex items-center justify-center text-xs text-slate-400">
                  Loading activity trends...
                </div>
              )}
            </div>
          </div>

          {/* Expiry Distribution Bar Chart */}
          <div className="med-card p-6 space-y-4">
            <div className="flex items-center justify-between">
              <div>
                <h3 className="text-base font-bold text-slate-900">Expiry Status Distribution</h3>
                <p className="text-xs text-slate-500">Breakdown of scanned inventory</p>
              </div>
            </div>
            <div className="h-64 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={expiryData} layout="vertical" margin={{ left: 10, right: 20 }}>
                  <CartesianGrid strokeDasharray="3 3" horizontal={false} stroke="#F1F5F9" />
                  <XAxis type="number" tick={{ fontSize: 11, fill: "#64748B" }} axisLine={false} tickLine={false} allowDecimals={false} />
                  <YAxis type="category" dataKey="name" tick={{ fontSize: 11, fill: "#1E293B" }} axisLine={false} tickLine={false} width={80} />
                  <Tooltip
                    contentStyle={{
                      backgroundColor: "#123047",
                      borderRadius: "0.75rem",
                      color: "#fff",
                      fontSize: "12px",
                      border: "none",
                    }}
                  />
                  <Bar dataKey="count" radius={[0, 6, 6, 0]}>
                    {expiryData.map((entry, index) => (
                      <Cell key={`cell-${index}`} fill={entry.color} />
                    ))}
                  </Bar>
                </BarChart>
              </ResponsiveContainer>
            </div>
          </div>
        </div>

        {/* Recent Scans Table */}
        <div className="med-card overflow-hidden">
          <div className="p-6 border-b border-slate-100 flex items-center justify-between">
            <div>
              <h3 className="text-base font-bold text-slate-900">Recent Medicine Packaging Scans</h3>
              <p className="text-xs text-slate-500">Latest OCR results, expiry status, and packaging integrity checks</p>
            </div>
            <Link
              href="/history"
              className="text-xs font-semibold text-teal-600 hover:text-teal-700 flex items-center gap-1"
            >
              <span>View full history</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </Link>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="bg-slate-50/70 border-b border-slate-100 text-[11px] font-semibold text-slate-500 uppercase tracking-wider">
                  <th className="py-3 px-6">Scanned Medicine</th>
                  <th className="py-3 px-4">Recognition Score</th>
                  <th className="py-3 px-4">Expiry Status</th>
                  <th className="py-3 px-4">Packaging Screening</th>
                  <th className="py-3 px-4">Timestamp</th>
                  <th className="py-3 px-6 text-right">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 text-xs">
                {stats?.recent_scans && stats.recent_scans.length > 0 ? (
                  stats.recent_scans.map((scan: any) => (
                    <tr key={scan.id} className="hover:bg-slate-50/60 transition-colors">
                      <td className="py-3.5 px-6 font-semibold text-slate-900">
                        <div className="flex items-center gap-2.5">
                          <div className="w-8 h-8 rounded-lg bg-teal-50 border border-teal-100 flex items-center justify-center text-teal-600 shrink-0 font-bold text-xs">
                            {scan.medicine_name ? scan.medicine_name[0] : "M"}
                          </div>
                          <div>
                            <p className="font-bold text-slate-900 text-xs">{scan.medicine_name || "Unidentified Package"}</p>
                            <p className="text-[11px] text-slate-400 font-normal truncate max-w-xs">{scan.generic_name || "N/A"}</p>
                          </div>
                        </div>
                      </td>
                      <td className="py-3.5 px-4">
                        <div className="flex items-center gap-2">
                          <div className="w-16 h-2 rounded-full bg-slate-100 overflow-hidden">
                            <div
                              className="h-full bg-teal-500 rounded-full"
                              style={{ width: `${Math.round(scan.confidence * 100)}%` }}
                            ></div>
                          </div>
                          <span className="font-semibold text-slate-700 text-xs">{Math.round(scan.confidence * 100)}%</span>
                        </div>
                      </td>
                      <td className="py-3.5 px-4">
                        <StatusBadge type="expiry" status={scan.expiry_status} size="sm" />
                      </td>
                      <td className="py-3.5 px-4">
                        <StatusBadge type="screening" status={scan.screening_status} size="sm" />
                      </td>
                      <td className="py-3.5 px-4 text-slate-400 text-[11px]">
                        {new Date(scan.created_at).toLocaleDateString("en-US", {
                          month: "short",
                          day: "numeric",
                          hour: "2-digit",
                          minute: "2-digit",
                        })}
                      </td>
                      <td className="py-3.5 px-6 text-right">
                        <Link
                          href={`/scan/${scan.id}`}
                          className="px-3 py-1.5 rounded-lg bg-slate-100 hover:bg-teal-50 hover:text-teal-700 text-slate-600 text-xs font-semibold transition-colors inline-block"
                        >
                          View Report
                        </Link>
                      </td>
                    </tr>
                  ))
                ) : (
                  <tr>
                    <td colSpan={6} className="py-12 text-center text-slate-400 text-xs">
                      No scans found in database. Start your first scan above!
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </div>

        {/* Safety & Compliance Disclaimer Callout */}
        <div className="p-4 rounded-2xl bg-blue-50/70 border border-blue-200 text-xs text-blue-900 flex items-start gap-3">
          <ShieldCheck className="w-5 h-5 text-blue-600 shrink-0 mt-0.5" />
          <div className="space-y-1">
            <h4 className="font-bold">Medical Safety & Regulatory Statement</h4>
            <p className="text-blue-800 text-[11px] leading-relaxed">
              MediCheck AI is an automated visual consistency and pharmaceutical reference support tool for academic demonstration. 
              Image screening compares package text with known pharmacopeial records and does not constitute chemical spectroscopy or definitive authenticity verification. 
              Never ingest medicines with compromised packaging or expired dates. Consult a licensed pharmacist or physician for medication decisions.
            </p>
          </div>
        </div>
      </main>
    </div>
  );
}
