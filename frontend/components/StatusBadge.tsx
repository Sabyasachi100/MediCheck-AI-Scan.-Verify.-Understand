import React from "react";
import { CheckCircle2, AlertTriangle, XCircle, HelpCircle, ShieldCheck, ShieldAlert, AlertOctagon } from "lucide-react";

interface StatusBadgeProps {
  type: "expiry" | "screening" | "category";
  status: string;
  size?: "sm" | "md";
}

export function StatusBadge({ type, status, size = "md" }: StatusBadgeProps) {
  const norm = (status || "").toLowerCase().replace(/ /g, "_");
  const isSm = size === "sm";

  if (type === "expiry") {
    switch (norm) {
      case "valid":
        return (
          <span className={`inline-flex items-center gap-1 font-semibold rounded-full bg-emerald-50 text-emerald-700 border border-emerald-200 ${isSm ? "text-[10px] px-2 py-0.5" : "text-xs px-2.5 py-1"}`}>
            <CheckCircle2 className={isSm ? "w-3 h-3" : "w-3.5 h-3.5"} />
            Valid
          </span>
        );
      case "expiring_soon":
        return (
          <span className={`inline-flex items-center gap-1 font-semibold rounded-full bg-amber-50 text-amber-700 border border-amber-200 ${isSm ? "text-[10px] px-2 py-0.5" : "text-xs px-2.5 py-1"}`}>
            <AlertTriangle className={isSm ? "w-3 h-3" : "w-3.5 h-3.5"} />
            Expiring Soon
          </span>
        );
      case "expired":
        return (
          <span className={`inline-flex items-center gap-1 font-semibold rounded-full bg-rose-50 text-rose-700 border border-rose-200 ${isSm ? "text-[10px] px-2 py-0.5" : "text-xs px-2.5 py-1"}`}>
            <XCircle className={isSm ? "w-3 h-3" : "w-3.5 h-3.5"} />
            Expired
          </span>
        );
      default:
        return (
          <span className={`inline-flex items-center gap-1 font-semibold rounded-full bg-slate-100 text-slate-600 border border-slate-200 ${isSm ? "text-[10px] px-2 py-0.5" : "text-xs px-2.5 py-1"}`}>
            <HelpCircle className={isSm ? "w-3 h-3" : "w-3.5 h-3.5"} />
            Unknown
          </span>
        );
    }
  }

  if (type === "screening") {
    if (norm.includes("no_inconsistency") || norm.includes("no_obvious")) {
      return (
        <span className={`inline-flex items-center gap-1 font-semibold rounded-full bg-teal-50 text-teal-800 border border-teal-200 ${isSm ? "text-[10px] px-2 py-0.5" : "text-xs px-2.5 py-1"}`}>
          <ShieldCheck className={isSm ? "w-3 h-3 text-teal-600" : "w-3.5 h-3.5 text-teal-600"} />
          Consistent Packaging
        </span>
      );
    } else if (norm.includes("potential_inconsistency") || norm.includes("potential")) {
      return (
        <span className={`inline-flex items-center gap-1 font-semibold rounded-full bg-rose-50 text-rose-800 border border-rose-200 ${isSm ? "text-[10px] px-2 py-0.5" : "text-xs px-2.5 py-1"}`}>
          <ShieldAlert className={isSm ? "w-3 h-3 text-rose-600" : "w-3.5 h-3.5 text-rose-600"} />
          Inconsistency Flagged
        </span>
      );
    } else if (norm.includes("manual_verification") || norm.includes("manual")) {
      return (
        <span className={`inline-flex items-center gap-1 font-semibold rounded-full bg-amber-50 text-amber-800 border border-amber-200 ${isSm ? "text-[10px] px-2 py-0.5" : "text-xs px-2.5 py-1"}`}>
          <AlertOctagon className={isSm ? "w-3 h-3 text-amber-600" : "w-3.5 h-3.5 text-amber-600"} />
          Verify Manually
        </span>
      );
    } else {
      return (
        <span className={`inline-flex items-center gap-1 font-semibold rounded-full bg-slate-100 text-slate-700 border border-slate-200 ${isSm ? "text-[10px] px-2 py-0.5" : "text-xs px-2.5 py-1"}`}>
          <HelpCircle className={isSm ? "w-3 h-3" : "w-3.5 h-3.5"} />
          Insufficient Info
        </span>
      );
    }
  }

  return (
    <span className="inline-flex items-center font-medium rounded-md bg-slate-100 text-slate-700 px-2 py-0.5 text-xs">
      {status}
    </span>
  );
}
