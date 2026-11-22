"use client";

import React, { useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  LayoutDashboard,
  ScanLine,
  History,
  BookOpen,
  Bot,
  BarChart3,
  Settings,
  ShieldCheck,
  ChevronLeft,
  ChevronRight,
  LogOut,
  Sparkles,
  Database,
} from "lucide-react";
import { useAuth } from "@/lib/auth-context";

const NAV_ITEMS = [
  { name: "Dashboard", href: "/dashboard", icon: LayoutDashboard },
  { name: "Scan Medicine", href: "/scan", icon: ScanLine, highlight: true },
  { name: "My Scans", href: "/history", icon: History },
  { name: "Medicine Explorer", href: "/medicines", icon: BookOpen },
  { name: "AI Assistant", href: "/assistant", icon: Bot },
  { name: "Reports & Analytics", href: "/reports", icon: BarChart3 },
  { name: "Settings", href: "/settings", icon: Settings },
];

export function Sidebar() {
  const pathname = usePathname();
  const { user, logout } = useAuth();
  const [collapsed, setCollapsed] = useState(false);

  return (
    <aside
      className={`fixed top-0 left-0 h-screen z-40 transition-all duration-300 flex flex-col justify-between ${
        collapsed ? "w-20" : "w-64"
      }`}
      style={{ backgroundColor: "#123047" }}
    >
      {/* Top Branding Section */}
      <div>
        <div className="flex items-center justify-between px-4 py-5 border-b border-white/10">
          <Link href="/dashboard" className="flex items-center gap-3 overflow-hidden">
            <div className="w-10 h-10 rounded-xl bg-teal-500/20 border border-teal-400/40 flex items-center justify-center shrink-0 shadow-inner">
              <ShieldCheck className="w-6 h-6 text-[#20B8A6]" />
            </div>
            {!collapsed && (
              <div className="flex flex-col">
                <span className="font-bold text-lg tracking-tight text-white flex items-center gap-1.5">
                  MediCheck <span className="text-[#20B8A6] font-semibold text-xs px-1.5 py-0.5 rounded bg-teal-500/10 border border-teal-500/30">AI</span>
                </span>
                <span className="text-[11px] text-slate-400 font-medium">Scan. Verify. Understand.</span>
              </div>
            )}
          </Link>
          <button
            onClick={() => setCollapsed(!collapsed)}
            className="text-slate-400 hover:text-white p-1 rounded-lg hover:bg-white/5 transition-colors"
            title={collapsed ? "Expand sidebar" : "Collapse sidebar"}
          >
            {collapsed ? <ChevronRight className="w-5 h-5" /> : <ChevronLeft className="w-5 h-5" />}
          </button>
        </div>

        {/* Navigation Links */}
        <nav className="p-3 space-y-1.5 mt-3">
          {NAV_ITEMS.map((item) => {
            const isActive = pathname === item.href || (item.href !== "/dashboard" && pathname.startsWith(item.href));
            const Icon = item.icon;

            return (
              <Link
                key={item.href}
                href={item.href}
                className={`flex items-center gap-3 px-3.5 py-2.5 rounded-xl font-medium text-sm transition-all group ${
                  isActive
                    ? "bg-[#20B8A6] text-white shadow-md shadow-teal-500/20"
                    : item.highlight
                    ? "text-teal-300 bg-teal-500/10 border border-teal-500/30 hover:bg-teal-500/20"
                    : "text-slate-300 hover:text-white hover:bg-white/5"
                }`}
                title={collapsed ? item.name : undefined}
              >
                <Icon
                  className={`w-5 h-5 shrink-0 transition-transform group-hover:scale-110 ${
                    isActive ? "text-white" : item.highlight ? "text-[#20B8A6]" : "text-slate-400 group-hover:text-white"
                  }`}
                />
                {!collapsed && (
                  <span className="truncate">{item.name}</span>
                )}
                {!collapsed && item.highlight && (
                  <span className="ml-auto text-[10px] uppercase font-bold tracking-wider px-1.5 py-0.5 rounded bg-teal-400/20 text-teal-200">
                    Scan
                  </span>
                )}
              </Link>
            );
          })}

          {user?.role === "admin" && (
            <Link
              href="/admin"
              className={`flex items-center gap-3 px-3.5 py-2.5 rounded-xl font-medium text-sm transition-all group ${
                pathname.startsWith("/admin")
                  ? "bg-purple-600 text-white shadow-md"
                  : "text-purple-300 hover:text-white hover:bg-purple-500/10"
              }`}
              title={collapsed ? "Reference Admin" : undefined}
            >
              <Database className="w-5 h-5 shrink-0 text-purple-400 group-hover:text-white" />
              {!collapsed && <span>Reference Admin</span>}
            </Link>
          )}
        </nav>
      </div>

      {/* Bottom Profile & Status Section */}
      <div className="p-3 border-t border-white/10 space-y-2">
        {!collapsed && (
          <div className="bg-white/5 rounded-xl p-3 border border-white/5 text-xs">
            <div className="flex items-center justify-between text-slate-400 mb-1">
              <span className="flex items-center gap-1">
                <Sparkles className="w-3.5 h-3.5 text-teal-400" />
                Demo Engine
              </span>
              <span className="text-[10px] px-1.5 py-0.5 rounded-full bg-emerald-500/20 text-emerald-400 font-semibold">Active</span>
            </div>
            <p className="text-slate-300 text-[11px] leading-tight">
              Local OCR & RAG active with verified CDSCO reference data.
            </p>
          </div>
        )}

        {user ? (
          <div className="flex items-center justify-between p-2 rounded-xl bg-white/5">
            <div className="flex items-center gap-2.5 overflow-hidden">
              <div className="w-8 h-8 rounded-full bg-teal-500 text-white font-bold text-xs flex items-center justify-center shrink-0">
                {user.full_name ? user.full_name[0].toUpperCase() : "U"}
              </div>
              {!collapsed && (
                <div className="truncate">
                  <div className="flex items-center gap-1.5">
                    <p className="text-xs font-semibold text-white truncate">{user.full_name || "User"}</p>
                    <span className="text-[9px] px-1 py-0.2 rounded font-bold uppercase tracking-wider bg-teal-400/20 text-teal-300">
                      {user.role}
                    </span>
                  </div>
                  <p className="text-[10px] text-slate-400 truncate">{user.email}</p>
                </div>
              )}
            </div>
            <button
              onClick={logout}
              className="text-slate-400 hover:text-rose-400 p-1.5 rounded-lg hover:bg-white/5 transition-colors"
              title="Sign out (JWT Session)"
            >
              <LogOut className="w-4 h-4" />
            </button>
          </div>
        ) : (
          <Link
            href="/login"
            className="flex items-center justify-center gap-2 w-full p-2.5 rounded-xl bg-[#20B8A6] hover:bg-[#189b8c] text-white text-xs font-semibold shadow-sm transition-all"
          >
            <ShieldCheck className="w-4 h-4" />
            {!collapsed && <span>Sign In / Register</span>}
          </Link>
        )}
      </div>
    </aside>
  );
}
