"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import {
  BarChart3,
  TrendingUp,
  ShieldCheck,
  CalendarClock,
  FileSpreadsheet,
  Download,
  Sparkles,
  PieChart as PieChartIcon,
} from "lucide-react";
import { Header } from "@/components/Header";
import { MetricCard } from "@/components/MetricCard";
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
  PieChart,
  Pie,
  Legend,
} from "recharts";

export default function ReportsPage() {
  const [stats, setStats] = useState<any>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    api.reports
      .getDashboard()
      .then((data) => setStats(data))
      .catch(console.error)
      .finally(() => setLoading(false));
  }, []);

  const expiryPieData = stats
    ? [
        { name: "Valid Shelf Life", value: stats.expiry_breakdown?.valid || 0, color: "#10B981" },
        { name: "Expiring Soon", value: stats.expiry_breakdown?.expiring_soon || 0, color: "#F59E0B" },
        { name: "Expired", value: stats.expiry_breakdown?.expired || 0, color: "#EF4444" },
        { name: "Unknown", value: stats.expiry_breakdown?.unknown || 0, color: "#94A3B8" },
      ]
    : [];

  const screeningPieData = stats
    ? [
        { name: "No Inconsistency", value: stats.screening_breakdown?.no_inconsistency || 0, color: "#20B8A6" },
        { name: "Potential Inconsistency", value: stats.screening_breakdown?.potential_inconsistency || 0, color: "#F43F5E" },
        { name: "Manual Verification", value: stats.screening_breakdown?.manual_verification_recommended || 0, color: "#F59E0B" },
        { name: "Insufficient Info", value: stats.screening_breakdown?.insufficient_information || 0, color: "#64748B" },
      ]
    : [];

  return (
    <div className="flex flex-col min-h-screen">
      <Header
        title="Reports & Pharmaceutical Analytics"
        subtitle="Aggregated analytics on packaging compliance, expiry timelines, and OCR performance."
        breadcrumbs={[{ label: "Reports" }]}
      />

      <main className="p-6 md:p-8 space-y-8 max-w-7xl mx-auto w-full">
        {/* KPI Metrics */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          <MetricCard
            title="Total Verified Scans"
            value={stats?.total_scans || 0}
            subtitle="Analyzed packages"
            icon={BarChart3}
            color="teal"
          />
          <MetricCard
            title="Recognition Match Rate"
            value={`${Math.round(((stats?.medicines_recognized || 1) / Math.max(stats?.total_scans || 1, 1)) * 100)}%`}
            subtitle="Verified against CDSCO"
            icon={TrendingUp}
            color="blue"
          />
          <MetricCard
            title="Expiry Risk Warnings"
            value={stats?.expiry_alerts || 0}
            subtitle="Expired or soon"
            icon={CalendarClock}
            color="amber"
          />
          <MetricCard
            title="Packaging Anomaly Flags"
            value={stats?.potential_anomalies || 0}
            subtitle="Missing statutory items"
            icon={ShieldCheck}
            color="rose"
          />
        </div>

        {/* Charts Row */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
          {/* Expiry Distribution Pie */}
          <div className="med-card p-6 space-y-4">
            <div>
              <h3 className="text-sm font-bold text-slate-900">Expiry Compliance Ratio</h3>
              <p className="text-xs text-slate-500">Distribution of evaluated package expiration dates</p>
            </div>
            <div className="h-64 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie
                    data={expiryPieData}
                    innerRadius={60}
                    outerRadius={90}
                    paddingAngle={4}
                    dataKey="value"
                  >
                    {expiryPieData.map((entry, index) => (
                      <Cell key={`cell-${index}`} fill={entry.color} />
                    ))}
                  </Pie>
                  <Tooltip
                    contentStyle={{
                      backgroundColor: "#123047",
                      borderRadius: "0.75rem",
                      color: "#fff",
                      fontSize: "12px",
                      border: "none",
                    }}
                  />
                  <Legend verticalAlign="bottom" height={36} wrapperStyle={{ fontSize: "11px" }} />
                </PieChart>
              </ResponsiveContainer>
            </div>
          </div>

          {/* Packaging Screening Breakdown */}
          <div className="med-card p-6 space-y-4">
            <div>
              <h3 className="text-sm font-bold text-slate-900">Packaging Integrity Verdicts</h3>
              <p className="text-xs text-slate-500">Automated statutory screening check results</p>
            </div>
            <div className="h-64 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie
                    data={screeningPieData}
                    innerRadius={60}
                    outerRadius={90}
                    paddingAngle={4}
                    dataKey="value"
                  >
                    {screeningPieData.map((entry, index) => (
                      <Cell key={`cell-${index}`} fill={entry.color} />
                    ))}
                  </Pie>
                  <Tooltip
                    contentStyle={{
                      backgroundColor: "#123047",
                      borderRadius: "0.75rem",
                      color: "#fff",
                      fontSize: "12px",
                      border: "none",
                    }}
                  />
                  <Legend verticalAlign="bottom" height={36} wrapperStyle={{ fontSize: "11px" }} />
                </PieChart>
              </ResponsiveContainer>
            </div>
          </div>
        </div>

        {/* Audit Compliance Table */}
        <div className="med-card p-6 space-y-4">
          <div className="flex items-center justify-between pb-3 border-b border-slate-100">
            <div>
              <h3 className="text-sm font-bold text-slate-900">Statutory Pharmaceutical Audit Standards</h3>
              <p className="text-xs text-slate-500">Rules applied during automated image packaging screening</p>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-4 text-xs">
            <div className="p-4 rounded-2xl bg-slate-50 border border-slate-100 space-y-1">
              <span className="font-bold text-slate-800">Rule 96 — Drugs & Cosmetics Rules</span>
              <p className="text-slate-600 text-[11px] leading-relaxed">
                Mandates that every drug packaging container must bear printed batch number, manufacturing license, expiration date, and manufacturer name.
              </p>
            </div>
            <div className="p-4 rounded-2xl bg-slate-50 border border-slate-100 space-y-1">
              <span className="font-bold text-slate-800">Schedule H & H1 Warning Red Strips</span>
              <p className="text-slate-600 text-[11px] leading-relaxed">
                Specific classes (e.g. Azithral 500, Augmentin 625) require distinct red warning borders specifying prescription-only administration.
              </p>
            </div>
            <div className="p-4 rounded-2xl bg-slate-50 border border-slate-100 space-y-1">
              <span className="font-bold text-slate-800">Alu-Alu Moisture Barrier Requirements</span>
              <p className="text-slate-600 text-[11px] leading-relaxed">
                Hygroscopic formulations (such as clavulanate potassium or telmisartan) require sealed Alu-Alu blister foils to prevent chemical degradation.
              </p>
            </div>
          </div>
        </div>
      </main>
    </div>
  );
}
