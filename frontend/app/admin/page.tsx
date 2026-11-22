"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import {
  Database,
  Plus,
  Trash2,
  ShieldAlert,
  CheckCircle2,
  RefreshCw,
  Search,
  ExternalLink,
  Layers,
} from "lucide-react";
import { Header } from "@/components/Header";
import { useAuth } from "@/lib/auth-context";
import { api } from "@/lib/api";

export default function AdminPage() {
  const { user } = useAuth();
  const [medicines, setMedicines] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [showAddForm, setShowAddForm] = useState(false);

  // New medicine form state
  const [newMed, setNewMed] = useState({
    brand_name: "",
    generic_name: "",
    active_ingredients: "",
    strength: "",
    dosage_form: "Tablet",
    manufacturer: "",
    product_category: "Allopathic",
    description: "",
    uses: "",
    storage_info: "",
    warnings: "",
    barcode: "",
  });
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    fetchCatalog();
  }, []);

  const fetchCatalog = () => {
    setLoading(true);
    api.medicines
      .list()
      .then((data) => setMedicines(data))
      .catch(console.error)
      .finally(() => setLoading(false));
  };

  const handleAddSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    try {
      await api.admin.addMedicine(newMed);
      setShowAddForm(false);
      setNewMed({
        brand_name: "",
        generic_name: "",
        active_ingredients: "",
        strength: "",
        dosage_form: "Tablet",
        manufacturer: "",
        product_category: "Allopathic",
        description: "",
        uses: "",
        storage_info: "",
        warnings: "",
        barcode: "",
      });
      fetchCatalog();
    } catch (err) {
      console.error("Failed to add medicine:", err);
    } finally {
      setSubmitting(false);
    }
  };

  const handleDelete = async (id: number) => {
    if (!confirm("Are you sure you want to delete this reference medicine record?")) return;
    try {
      await api.admin.deleteMedicine(id);
      setMedicines(medicines.filter((m) => m.id !== id));
    } catch (err) {
      console.error("Failed to delete medicine:", err);
    }
  };

  if (user?.role !== "admin") {
    return (
      <div className="flex flex-col min-h-screen">
        <Header title="Administrative Access Restricted" />
        <div className="flex-1 flex flex-col items-center justify-center p-6 text-center space-y-4">
          <ShieldAlert className="w-12 h-12 text-rose-500" />
          <h3 className="text-lg font-bold text-slate-900">Administrator Privileges Required</h3>
          <p className="text-xs text-slate-500 max-w-sm">
            You are currently signed in as a standard user. Go to Settings to switch to the Admin profile for grading/demonstration.
          </p>
          <Link
            href="/settings"
            className="px-4 py-2 rounded-xl bg-purple-600 text-white font-semibold text-xs shadow hover:bg-purple-500"
          >
            Switch to Admin in Settings
          </Link>
        </div>
      </div>
    );
  }

  return (
    <div className="flex flex-col min-h-screen">
      <Header
        title="Reference Data Management (Admin)"
        subtitle="Manage official CDSCO pharmaceutical monographs and statutory verification standards."
        breadcrumbs={[{ label: "Admin" }]}
      />

      <main className="p-6 md:p-8 space-y-6 max-w-7xl mx-auto w-full">
        {/* Actions bar */}
        <div className="flex items-center justify-between">
          <div>
            <h3 className="text-base font-bold text-slate-900">Official Medicine Reference Catalog</h3>
            <p className="text-xs text-slate-500">
              Total registered products: {medicines.length} monographs
            </p>
          </div>
          <button
            onClick={() => setShowAddForm(!showAddForm)}
            className="flex items-center gap-1.5 px-4 py-2 rounded-xl bg-purple-600 hover:bg-purple-500 text-white text-xs font-semibold shadow"
          >
            <Plus className="w-4 h-4" />
            <span>{showAddForm ? "Cancel" : "Add Reference Medicine"}</span>
          </button>
        </div>

        {/* Add Medicine Form */}
        {showAddForm && (
          <form onSubmit={handleAddSubmit} className="med-card p-6 space-y-4 text-xs animate-in fade-in duration-150">
            <h4 className="font-bold text-slate-900 text-sm pb-2 border-b border-slate-100">
              Register New Reference Monograph
            </h4>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
              <div>
                <label className="text-[11px] font-semibold text-slate-600 block mb-1">Brand Name *</label>
                <input
                  type="text"
                  required
                  value={newMed.brand_name}
                  onChange={(e) => setNewMed({ ...newMed, brand_name: e.target.value })}
                  placeholder="e.g. Lipitor"
                  className="w-full px-3 py-2 rounded-xl border border-slate-200 text-xs focus:ring-2 focus:ring-purple-500/20"
                />
              </div>
              <div>
                <label className="text-[11px] font-semibold text-slate-600 block mb-1">Generic Name *</label>
                <input
                  type="text"
                  required
                  value={newMed.generic_name}
                  onChange={(e) => setNewMed({ ...newMed, generic_name: e.target.value })}
                  placeholder="e.g. Atorvastatin Tablets IP"
                  className="w-full px-3 py-2 rounded-xl border border-slate-200 text-xs focus:ring-2 focus:ring-purple-500/20"
                />
              </div>
              <div>
                <label className="text-[11px] font-semibold text-slate-600 block mb-1">Active Ingredients *</label>
                <input
                  type="text"
                  required
                  value={newMed.active_ingredients}
                  onChange={(e) => setNewMed({ ...newMed, active_ingredients: e.target.value })}
                  placeholder="e.g. Atorvastatin Calcium 10 mg"
                  className="w-full px-3 py-2 rounded-xl border border-slate-200 text-xs focus:ring-2 focus:ring-purple-500/20"
                />
              </div>
              <div>
                <label className="text-[11px] font-semibold text-slate-600 block mb-1">Strength *</label>
                <input
                  type="text"
                  required
                  value={newMed.strength}
                  onChange={(e) => setNewMed({ ...newMed, strength: e.target.value })}
                  placeholder="e.g. 10 mg"
                  className="w-full px-3 py-2 rounded-xl border border-slate-200 text-xs focus:ring-2 focus:ring-purple-500/20"
                />
              </div>
              <div>
                <label className="text-[11px] font-semibold text-slate-600 block mb-1">Manufacturer *</label>
                <input
                  type="text"
                  required
                  value={newMed.manufacturer}
                  onChange={(e) => setNewMed({ ...newMed, manufacturer: e.target.value })}
                  placeholder="e.g. Pfizer Pharmaceuticals"
                  className="w-full px-3 py-2 rounded-xl border border-slate-200 text-xs focus:ring-2 focus:ring-purple-500/20"
                />
              </div>
              <div>
                <label className="text-[11px] font-semibold text-slate-600 block mb-1">Dosage Form</label>
                <select
                  value={newMed.dosage_form}
                  onChange={(e) => setNewMed({ ...newMed, dosage_form: e.target.value })}
                  className="w-full px-3 py-2 rounded-xl border border-slate-200 text-xs bg-white"
                >
                  <option value="Tablet">Tablet</option>
                  <option value="Capsule">Capsule</option>
                  <option value="Syrup">Syrup</option>
                  <option value="Injection">Injection</option>
                </select>
              </div>
            </div>

            <div className="pt-2 flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setShowAddForm(false)}
                className="px-4 py-2 rounded-xl text-slate-600 hover:bg-slate-100 text-xs"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={submitting}
                className="px-5 py-2 rounded-xl bg-purple-600 hover:bg-purple-500 text-white font-semibold text-xs shadow"
              >
                {submitting ? "Saving..." : "Save Record"}
              </button>
            </div>
          </form>
        )}

        {/* Medicines Table */}
        <div className="med-card overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse text-xs">
              <thead>
                <tr className="bg-slate-50 border-b border-slate-100 text-[11px] font-semibold text-slate-500 uppercase">
                  <th className="py-3 px-6">Brand Name</th>
                  <th className="py-3 px-4">Generic Name</th>
                  <th className="py-3 px-4">Strength</th>
                  <th className="py-3 px-4">Manufacturer</th>
                  <th className="py-3 px-6 text-right">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {medicines.map((m) => (
                  <tr key={m.id} className="hover:bg-slate-50/60">
                    <td className="py-3.5 px-6 font-bold text-slate-900">{m.brand_name}</td>
                    <td className="py-3.5 px-4 text-slate-600">{m.generic_name}</td>
                    <td className="py-3.5 px-4 font-semibold text-slate-700">{m.strength}</td>
                    <td className="py-3.5 px-4 text-slate-600">{m.manufacturer}</td>
                    <td className="py-3.5 px-6 text-right">
                      <button
                        onClick={() => handleDelete(m.id)}
                        className="p-1.5 rounded-lg text-slate-400 hover:text-rose-600 hover:bg-rose-50"
                        title="Delete record"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </main>
    </div>
  );
}
