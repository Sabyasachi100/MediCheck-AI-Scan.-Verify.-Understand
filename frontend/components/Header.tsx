"use client";

import React, { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  Search,
  Bell,
  Sparkles,
  ShieldAlert,
  CalendarClock,
  ExternalLink,
  User as UserIcon,
} from "lucide-react";
import { useAuth } from "@/lib/auth-context";

interface HeaderProps {
  title?: string;
  subtitle?: string;
  breadcrumbs?: { label: string; href?: string }[];
}

export function Header({ title = "Dashboard", subtitle, breadcrumbs }: HeaderProps) {
  const router = useRouter();
  const { user } = useAuth();
  const [searchQuery, setSearchQuery] = useState("");
  const [showNotifications, setShowNotifications] = useState(false);

  const handleSearchSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (searchQuery.trim()) {
      router.push(`/medicines?search=${encodeURIComponent(searchQuery.trim())}`);
    }
  };

  return (
    <header className="sticky top-0 z-30 bg-white/90 backdrop-blur-md border-b border-slate-200/80 px-6 py-4">
      <div className="flex items-center justify-between gap-4">
        {/* Left: Title & Breadcrumbs */}
        <div>
          {breadcrumbs && breadcrumbs.length > 0 && (
            <div className="flex items-center gap-1.5 text-xs text-slate-400 mb-0.5">
              <Link href="/dashboard" className="hover:text-slate-600 transition-colors">
                MediCheck
              </Link>
              {breadcrumbs.map((b, idx) => (
                <React.Fragment key={idx}>
                  <span>/</span>
                  {b.href ? (
                    <Link href={b.href} className="hover:text-slate-600 transition-colors">
                      {b.label}
                    </Link>
                  ) : (
                    <span className="text-slate-700 font-medium">{b.label}</span>
                  )}
                </React.Fragment>
              ))}
            </div>
          )}
          <h1 className="text-xl font-bold text-slate-900 tracking-tight">{title}</h1>
          {subtitle && <p className="text-xs text-slate-500 mt-0.5">{subtitle}</p>}
        </div>

        {/* Center/Right Search */}
        <div className="flex items-center gap-3">
          <form onSubmit={handleSearchSubmit} className="relative hidden md:block w-72">
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              placeholder="Search reference medicines, drugs..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="w-full pl-9 pr-4 py-2 text-xs rounded-xl bg-slate-100/80 border border-slate-200 focus:bg-white focus:outline-none focus:ring-2 focus:ring-teal-500/20 focus:border-teal-500 transition-all placeholder:text-slate-400"
            />
          </form>

          {/* Demo Mode Badge */}
          <div className="hidden sm:flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-teal-50 border border-teal-200 text-teal-800 text-xs font-medium">
            <span className="w-2 h-2 rounded-full bg-teal-500 animate-pulse"></span>
            <span>Academic Demo Mode</span>
          </div>

          {/* Quick Scan CTA */}
          <Link
            href="/scan"
            className="flex items-center gap-1.5 px-3.5 py-1.5 rounded-xl bg-[#20B8A6] hover:bg-[#199d8e] text-white text-xs font-semibold shadow-sm transition-all hover:shadow"
          >
            <Sparkles className="w-3.5 h-3.5" />
            <span>Scan Medicine</span>
          </Link>

          {/* Notifications Dropdown */}
          <div className="relative">
            <button
              onClick={() => setShowNotifications(!showNotifications)}
              className="relative p-2 rounded-xl text-slate-500 hover:text-slate-800 hover:bg-slate-100 transition-colors"
              title="Notifications"
            >
              <Bell className="w-4 h-4" />
              <span className="absolute top-1.5 right-1.5 w-2 h-2 bg-amber-500 rounded-full"></span>
            </button>

            {showNotifications && (
              <div className="absolute right-0 mt-2 w-80 bg-white rounded-2xl shadow-xl border border-slate-100 p-4 z-50 animate-in fade-in slide-in-from-top-2 duration-150">
                <div className="flex items-center justify-between pb-3 border-b border-slate-100">
                  <h4 className="text-xs font-bold text-slate-900">Safety & Expiry Alerts</h4>
                  <span className="text-[10px] text-teal-600 font-semibold">2 New</span>
                </div>
                <div className="mt-3 space-y-2.5">
                  <div className="flex gap-2.5 p-2 rounded-xl bg-amber-50/60 border border-amber-100 text-xs">
                    <CalendarClock className="w-4 h-4 text-amber-600 shrink-0 mt-0.5" />
                    <div>
                      <p className="font-semibold text-amber-900 text-[11px]">Augmentin 625 Duo Expiring</p>
                      <p className="text-[10px] text-amber-700 leading-tight">Batch AG7741 expires within 30 days.</p>
                    </div>
                  </div>
                  <div className="flex gap-2.5 p-2 rounded-xl bg-rose-50/60 border border-rose-100 text-xs">
                    <ShieldAlert className="w-4 h-4 text-rose-600 shrink-0 mt-0.5" />
                    <div>
                      <p className="font-semibold text-rose-900 text-[11px]">Packaging Discrepancy Flagged</p>
                      <p className="text-[10px] text-rose-700 leading-tight">Azithral 500 missing batch imprint.</p>
                    </div>
                  </div>
                </div>
                <Link
                  href="/history"
                  onClick={() => setShowNotifications(false)}
                  className="block text-center text-[11px] font-semibold text-teal-600 hover:text-teal-700 mt-3 pt-2 border-t border-slate-100"
                >
                  View All Scans & History →
                </Link>
              </div>
            )}
          </div>

          {/* User Avatar & JWT Authentication Status */}
          {user ? (
            <Link
              href="/settings"
              className="flex items-center gap-2 p-1.5 rounded-xl hover:bg-slate-100 transition-colors border border-slate-200/60 bg-white"
              title={`Logged in as ${user.email} (${user.role})`}
            >
              <div className="w-8 h-8 rounded-xl bg-teal-50 border border-teal-200 flex items-center justify-center text-teal-700 font-bold text-xs">
                {user.full_name ? user.full_name[0].toUpperCase() : "U"}
              </div>
              <div className="hidden sm:block text-left text-xs pr-1">
                <p className="font-semibold text-slate-800 leading-tight truncate max-w-[120px]">{user.full_name || user.email}</p>
                <span className="text-[10px] text-teal-600 font-medium capitalize">{user.role}</span>
              </div>
            </Link>
          ) : (
            <Link
              href="/login"
              className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-slate-900 hover:bg-slate-800 text-white text-xs font-semibold shadow-sm transition-all"
            >
              <UserIcon className="w-3.5 h-3.5 text-[#20B8A6]" />
              <span>Sign In</span>
            </Link>
          )}
        </div>
      </div>
    </header>
  );
}
