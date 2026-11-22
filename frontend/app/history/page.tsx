"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import {
  History,
  Search,
  Filter,
  Trash2,
  ExternalLink,
  RefreshCw,
  Calendar,
  AlertTriangle,
  ArrowRight,
  FileSpreadsheet,
} from "lucide-react";
import { Header } from "@/components/Header";
import { StatusBadge } from "@/components/StatusBadge";
import { api } from "@/lib/api";

export default function HistoryPage() {
  const [scans, setScans] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");
  const [expiryFilter, setExpiryFilter] = useState("");
  const [screeningFilter, setScreeningFilter] = useState("");

  useEffect(() => {
    fetchScans();
  }, [search, expiryFilter, screeningFilter]);

  const fetchScans = () => {
    setLoading(true);
    api.scans
      .list({
        search: search || undefined,
        expiry_status: expiryFilter || undefined,
        screening_status: screeningFilter || undefined,
      })
      .then((data) => {
        setScans(data);
      })
      .catch((err) => {
        console.error("Failed to load scans:", err);
      })
      .finally(() => {
        setLoading(false);
      });
  };

  const handleDelete = async (id: number) => {
    if (!confirm("Are you sure you want to delete this scan record?")) return;
    try {
      await api.scans.delete(id);
      setScans(scans.filter((s) => s.id !== id));
    } catch (err) {
      console.error("Failed to delete scan:", err);
    }
  };

  return (
    <div className="flex flex-col min-h-screen">
      <Header
        title="Scan History & Records"
        subtitle="Review, filter, and audit past pharmaceutical packaging scans and OCR extractions."
        breadcrumbs={[{ label: "My Scans" }]}
      />

      <main className="p-6 md:p-8 space-y-6 max-w-7xl mx-auto w-full">
        {/* Filters & Search Toolbar */}
        <div className="med-card p-4 space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="relative flex-1 min-w-[240px]">
              <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                placeholder="Search scans by medicine brand, generic name..."
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                className="w-full pl-9 pr-4 py-2 text-xs rounded-xl bg-slate-50 border border-slate-200 focus:bg-white focus:outline-none focus:ring-2 focus:ring-teal-500/20 focus:border-teal-500"
              />
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <select
                value={expiryFilter}
                onChange={(e) => setExpiryFilter(e.target.value)}
                className="px-3 py-2 text-xs rounded-xl bg-slate-50 border border-slate-200 text-slate-700 focus:outline-none focus:ring-2 focus:ring-teal-500/20"
              >
                <option value="">All Expiry Statuses</option>
                <option value="valid">Valid Shelf Life</option>
                <option value="expiring_soon">Expiring Soon (&lt; 60 days)</option>
                <option value="expired">Expired</option>
                <option value="unknown">Unknown</option>
              </select>

              <select
                value={screeningFilter}
                onChange={(e) => setScreeningFilter(e.target.value)}
                className="px-3 py-2 text-xs rounded-xl bg-slate-50 border border-slate-200 text-slate-700 focus:outline-none focus:ring-2 focus:ring-teal-500/20"
              >
                <option value="">All Screening Verdicts</option>
                <option value="no_inconsistency">No Inconsistency</option>
                <option value="potential_inconsistency">Potential Inconsistency</option>
                <option value="manual_verification_recommended">Manual Verification</option>
                <option value="insufficient_information">Insufficient Info</option>
              </select>

              <Link
                href="/scan"
                className="px-4 py-2 rounded-xl bg-teal-500 hover:bg-teal-400 text-white text-xs font-semibold shadow-sm transition-colors"
              >
                + New Scan
              </Link>
            </div>
          </div>
        </div>

        {/* Scan Records Table */}
        <div className="med-card overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="bg-slate-50/70 border-b border-slate-100 text-[11px] font-semibold text-slate-500 uppercase tracking-wider">
                  <th className="py-3.5 px-6">Scanned Medicine</th>
                  <th className="py-3.5 px-4">Recognition Score</th>
                  <th className="py-3.5 px-4">Expiry Status</th>
                  <th className="py-3.5 px-4">Packaging Screening</th>
                  <th className="py-3.5 px-4">Date Recorded</th>
                  <th className="py-3.5 px-6 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 text-xs">
                {loading ? (
                  <tr>
                    <td colSpan={6} className="py-12 text-center text-slate-400">
                      <RefreshCw className="w-6 h-6 animate-spin mx-auto text-teal-500 mb-2" />
                      Loading scan history...
                    </td>
                  </tr>
                ) : scans.length > 0 ? (
                  scans.map((scan) => (
                    <tr key={scan.id} className="hover:bg-slate-50/60 transition-colors">
                      <td className="py-3.5 px-6 font-semibold text-slate-900">
                        <div className="flex items-center gap-3">
                          <div className="w-9 h-9 rounded-xl bg-teal-50 border border-teal-100 flex items-center justify-center text-teal-700 font-bold text-xs shrink-0">
                            {scan.medicine_name ? scan.medicine_name[0] : "M"}
                          </div>
                          <div>
                            <div className="flex items-center gap-1.5">
                              <p className="font-bold text-slate-900 text-xs">{scan.medicine_name || "Unidentified Medicine"}</p>
                              {scan.is_demo && (
                                <span className="text-[9px] font-bold px-1.5 py-0.2 rounded bg-slate-100 text-slate-500">
                                  Demo
                                </span>
                              )}
                            </div>
                            <p className="text-[11px] text-slate-400 font-normal truncate max-w-xs">{scan.generic_name || "Packaging formulation"}</p>
                          </div>
                        </div>
                      </td>
                      <td className="py-3.5 px-4">
                        <div className="flex items-center gap-2">
                          <div className="w-14 h-2 rounded-full bg-slate-100 overflow-hidden">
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
                      <td className="py-3.5 px-4 text-slate-500 text-[11px]">
                        {new Date(scan.created_at).toLocaleDateString("en-US", {
                          month: "short",
                          day: "numeric",
                          year: "numeric",
                        })}
                      </td>
                      <td className="py-3.5 px-6 text-right">
                        <div className="flex items-center justify-end gap-2">
                          <Link
                            href={`/scan/${scan.id}`}
                            className="px-3 py-1.5 rounded-lg bg-teal-50 hover:bg-teal-100 text-teal-700 font-semibold text-xs transition-colors"
                          >
                            View Report
                          </Link>
                          <button
                            onClick={() => handleDelete(scan.id)}
                            className="p-1.5 rounded-lg text-slate-400 hover:text-rose-600 hover:bg-rose-50 transition-colors"
                            title="Delete scan"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))
                ) : (
                  <tr>
                    <td colSpan={6} className="py-12 text-center text-slate-400">
                      No matching scans found. Start by scanning a new medicine packaging.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </div>
      </main>
    </div>
  );
}
