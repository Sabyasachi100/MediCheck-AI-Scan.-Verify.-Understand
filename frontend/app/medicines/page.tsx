"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import {
  BookOpen,
  Search,
  Filter,
  ExternalLink,
  ShieldCheck,
  AlertTriangle,
  Building,
  Pill,
  Sparkles,
  Bot,
  X,
} from "lucide-react";
import { Header } from "@/components/Header";
import { api } from "@/lib/api";

export default function MedicinesPage() {
  const [medicines, setMedicines] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");
  const [categoryFilter, setCategoryFilter] = useState("");
  const [dosageFilter, setDosageFilter] = useState("");

  const [selectedMed, setSelectedMed] = useState<any | null>(null);

  useEffect(() => {
    fetchMedicines();
  }, [search, categoryFilter, dosageFilter]);

  const fetchMedicines = () => {
    setLoading(true);
    api.medicines
      .list({
        search: search || undefined,
        category: categoryFilter || undefined,
        dosage_form: dosageFilter || undefined,
      })
      .then((data) => {
        setMedicines(data);
      })
      .catch((err) => {
        console.error("Failed to load medicines:", err);
      })
      .finally(() => {
        setLoading(false);
      });
  };

  const openMedicineModal = async (med: any) => {
    try {
      const full = await api.medicines.getById(med.id);
      setSelectedMed(full);
    } catch {
      setSelectedMed(med);
    }
  };

  return (
    <div className="flex flex-col min-h-screen">
      <Header
        title="Medicine Reference Explorer"
        subtitle="Search verified pharmaceutical monographs from the Indian Pharmacopoeia & CDSCO gazette."
        breadcrumbs={[{ label: "Medicines" }]}
      />

      <main className="p-6 md:p-8 space-y-6 max-w-7xl mx-auto w-full">
        {/* Search & Filters */}
        <div className="med-card p-4 space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="relative flex-1 min-w-[260px]">
              <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                placeholder="Search by brand name, active chemical ingredient, or manufacturer..."
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                className="w-full pl-9 pr-4 py-2 text-xs rounded-xl bg-slate-50 border border-slate-200 focus:bg-white focus:outline-none focus:ring-2 focus:ring-teal-500/20 focus:border-teal-500"
              />
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <select
                value={categoryFilter}
                onChange={(e) => setCategoryFilter(e.target.value)}
                className="px-3 py-2 text-xs rounded-xl bg-slate-50 border border-slate-200 text-slate-700 focus:outline-none focus:ring-2 focus:ring-teal-500/20"
              >
                <option value="">All Therapeutic Classes</option>
                <option value="Analgesic / Antipyretic">Analgesic / Antipyretic</option>
                <option value="Antibiotic (Penicillin / Beta-lactamase inhibitor)">Antibiotic</option>
                <option value="Antihistamine (Second Generation)">Antihistamine</option>
                <option value="Antihypertensive (Angiotensin II Receptor Blocker - ARB)">Antihypertensive</option>
                <option value="Proton Pump Inhibitor (PPI)">Proton Pump Inhibitor</option>
                <option value="Antidiabetic (Biguanide)">Antidiabetic</option>
              </select>

              <select
                value={dosageFilter}
                onChange={(e) => setDosageFilter(e.target.value)}
                className="px-3 py-2 text-xs rounded-xl bg-slate-50 border border-slate-200 text-slate-700 focus:outline-none focus:ring-2 focus:ring-teal-500/20"
              >
                <option value="">All Dosage Forms</option>
                <option value="Tablet">Tablet</option>
                <option value="Capsule">Capsule</option>
                <option value="Syrup">Syrup</option>
              </select>
            </div>
          </div>
        </div>

        {/* Medicines Catalog Grid */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {medicines.map((med) => (
            <div
              key={med.id}
              onClick={() => openMedicineModal(med)}
              className="med-card p-5 med-card-hover cursor-pointer space-y-4 flex flex-col justify-between"
            >
              <div className="space-y-2">
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <h3 className="font-bold text-slate-900 text-base">{med.brand_name}</h3>
                    <p className="text-xs text-slate-500 font-medium">{med.generic_name}</p>
                  </div>
                  <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-teal-50 text-teal-800 border border-teal-200 shrink-0">
                    {med.strength}
                  </span>
                </div>

                <p className="text-xs text-slate-600 line-clamp-2 leading-relaxed">
                  {med.description || med.uses}
                </p>
              </div>

              <div className="pt-3 border-t border-slate-100 flex items-center justify-between text-[11px] text-slate-500">
                <span className="truncate max-w-[160px] font-medium">{med.manufacturer}</span>
                <span className="font-semibold text-teal-600 hover:text-teal-700">View Monograph →</span>
              </div>
            </div>
          ))}
        </div>

        {/* Medicine Detail Modal */}
        {selectedMed && (
          <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-sm z-50 flex items-center justify-center p-4">
            <div className="bg-white rounded-3xl max-w-2xl w-full max-h-[90vh] overflow-y-auto p-6 md:p-8 space-y-6 shadow-2xl border border-slate-100 animate-in fade-in zoom-in-95 duration-150">
              <div className="flex items-start justify-between pb-4 border-b border-slate-100">
                <div>
                  <div className="flex items-center gap-2">
                    <h3 className="text-xl font-extrabold text-slate-900 tracking-tight">
                      {selectedMed.brand_name}
                    </h3>
                    <span className="text-xs font-bold px-2.5 py-0.5 rounded-full bg-teal-50 text-teal-800 border border-teal-200">
                      {selectedMed.strength}
                    </span>
                  </div>
                  <p className="text-xs text-slate-500 font-medium mt-0.5">{selectedMed.generic_name}</p>
                </div>
                <button
                  onClick={() => setSelectedMed(null)}
                  className="p-1.5 rounded-xl text-slate-400 hover:text-slate-700 hover:bg-slate-100"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>

              <div className="space-y-4 text-xs">
                <div>
                  <h4 className="font-bold text-slate-900 text-xs uppercase tracking-wider mb-1">Product Description</h4>
                  <p className="text-slate-600 leading-relaxed">{selectedMed.description}</p>
                </div>

                <div className="grid grid-cols-2 gap-4">
                  <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-100">
                    <p className="font-bold text-slate-800">Approved Indications / Uses</p>
                    <p className="text-slate-600 mt-1 leading-relaxed text-[11px]">{selectedMed.uses}</p>
                  </div>
                  <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-100">
                    <p className="font-bold text-slate-800">Recommended Storage</p>
                    <p className="text-slate-600 mt-1 leading-relaxed text-[11px]">{selectedMed.storage_info}</p>
                  </div>
                </div>

                <div className="p-4 rounded-xl bg-amber-50/70 border border-amber-200 text-amber-900 space-y-1">
                  <p className="font-bold">Regulatory Warnings & Contraindications</p>
                  <p className="text-[11px] text-amber-800 leading-relaxed">{selectedMed.warnings}</p>
                </div>

                <div className="pt-2 border-t border-slate-100 grid grid-cols-2 gap-2 text-[11px] text-slate-500">
                  <p><span className="font-semibold text-slate-700">Manufacturer:</span> {selectedMed.manufacturer}</p>
                  <p><span className="font-semibold text-slate-700">Dosage Form:</span> {selectedMed.dosage_form}</p>
                  <p><span className="font-semibold text-slate-700">Source:</span> {selectedMed.source_type}</p>
                  <p><span className="font-semibold text-slate-700">Barcode Identifier:</span> {selectedMed.barcode || "N/A"}</p>
                </div>

                <div className="pt-4 flex items-center justify-between">
                  <Link
                    href={`/assistant`}
                    className="flex items-center gap-1.5 px-4 py-2 rounded-xl bg-teal-500 hover:bg-teal-400 text-white font-semibold text-xs shadow"
                  >
                    <Bot className="w-4 h-4" />
                    <span>Ask AI About This Medicine</span>
                  </Link>

                  {selectedMed.source_url && (
                    <a
                      href={selectedMed.source_url}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="flex items-center gap-1 text-slate-500 hover:text-slate-800 text-xs font-medium"
                    >
                      <span>CDSCO Official Portal</span>
                      <ExternalLink className="w-3.5 h-3.5" />
                    </a>
                  )}
                </div>
              </div>
            </div>
          </div>
        )}
      </main>
    </div>
  );
}
