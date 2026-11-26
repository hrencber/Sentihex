"use client";

import { useState, useRef, useEffect } from "react";
import { createPortal } from "react-dom";
import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  GraduationCap,
  LogOut,
  PanelLeftClose,
  PanelLeftOpen,
  User,
  Settings,
  ChevronRight,
  ChevronLeft,
  Mail,
  ChevronDown,
  CheckCircle2,
  Circle,
  PlayCircle,
} from "lucide-react";
import { logout } from "@/lib/actions/auth";
import { getT } from "@/lib/i18n";
import BrandMark from "@/components/BrandMark";
import type { SessionPayload } from "@/lib/session";

type MenuSection = "main" | "profile";

/** Sol panelde "Eğitimlerim" altında listelenen eğitim. */
export type NavTraining = { id: string; title: string; href: string; status: "not_started" | "in_progress" | "completed" };

export default function AppShell({
  session,
  trainings = [],
  children,
}: {
  session: SessionPayload;
  trainings?: NavTraining[];
  children: React.ReactNode;
}) {
  const [open, setOpen] = useState(true);
  const [trainingsOpen, setTrainingsOpen] = useState(true);
  const [profileOpen, setProfileOpen] = useState(false);
  const [section, setSection] = useState<MenuSection>("main");
  const [dropdownStyle, setDropdownStyle] = useState<React.CSSProperties>({});
  const triggerRef = useRef<HTMLButtonElement>(null);
  const dropdownRef = useRef<HTMLDivElement>(null);
  const pathname = usePathname();
  const t = getT(session.language);
  const initial = (session.name?.trim()?.[0] ?? "?").toLocaleUpperCase("tr-TR");

  useEffect(() => {
    function handleClickOutside(e: MouseEvent) {
      const target = e.target as Node;
      const inTrigger = triggerRef.current?.contains(target);
      const inDropdown = dropdownRef.current?.contains(target);
      if (!inTrigger && !inDropdown) {
        setProfileOpen(false);
        setSection("main");
      }
    }
    if (profileOpen) document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, [profileOpen]);

  function openMenu() {
    if (profileOpen) {
      setProfileOpen(false);
      setSection("main");
      return;
    }
    if (triggerRef.current) {
      const rect = triggerRef.current.getBoundingClientRect();
      // Sidebar her zaman ekranın sol kenarından başlar (x=0)
      // Dropdown genişliği: açık sidebar genişliği (w-64 = 256px), her iki durumda da aynı
      setDropdownStyle({
        position: "fixed",
        bottom: `${window.innerHeight - rect.top + 8}px`,
        left: "8px",
        width: "240px",
        zIndex: 9999,
      });
    }
    setSection("main");
    setProfileOpen(true);
  }

  const dropdown = (
    <div
      ref={dropdownRef}
      style={dropdownStyle}
      className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-xl shadow-slate-300/30"
    >
      {/* MAIN */}
      {section === "main" && (
        <>
          <div className="flex items-center gap-3 border-b border-slate-100 p-4">
            <div className="flex h-10 w-10 flex-shrink-0 items-center justify-center rounded-full bg-blue-100 text-sm font-semibold text-blue-700 ring-2 ring-blue-200">
              {initial}
            </div>
            <div className="min-w-0 flex-1">
              <p className="truncate text-sm font-semibold text-slate-900">{session.name}</p>
              <p className="truncate text-xs text-slate-500">{session.email}</p>
            </div>
          </div>
          <div className="p-2">
            <button
              onClick={() => setSection("profile")}
              className="flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-sm text-slate-700 transition-colors hover:bg-slate-100"
            >
              <User className="h-4 w-4 flex-shrink-0 text-slate-400" />
              <span className="flex-1 text-left">{t.profile}</span>
              <ChevronRight className="h-4 w-4 text-slate-300" />
            </button>
            <div className="my-1 border-t border-slate-100" />
            <form action={logout}>
              <button
                type="submit"
                className="flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-sm text-red-600 transition-colors hover:bg-red-50"
              >
                <LogOut className="h-4 w-4 flex-shrink-0" />
                {t.logout}
              </button>
            </form>
          </div>
        </>
      )}

      {/* PROFILE */}
      {section === "profile" && (
        <>
          <div className="flex items-center gap-2 border-b border-slate-100 px-4 py-3">
            <button
              onClick={() => setSection("main")}
              className="flex h-7 w-7 items-center justify-center rounded-lg text-slate-400 transition-colors hover:bg-slate-100 hover:text-slate-700"
            >
              <ChevronLeft className="h-4 w-4" />
            </button>
            <span className="text-sm font-semibold text-slate-800">{t.profile}</span>
          </div>
          <div className="space-y-3 p-4">
            <div className="flex items-center gap-3 rounded-xl bg-slate-50 px-3 py-3">
              <User className="h-4 w-4 flex-shrink-0 text-slate-400" />
              <div className="min-w-0">
                <p className="text-xs text-slate-400">{t.adminDetailName}</p>
                <p className="truncate text-sm font-medium text-slate-800">{session.name}</p>
              </div>
            </div>
            <div className="flex items-center gap-3 rounded-xl bg-slate-50 px-3 py-3">
              <Mail className="h-4 w-4 flex-shrink-0 text-slate-400" />
              <div className="min-w-0">
                <p className="text-xs text-slate-400">{t.adminDetailEmail}</p>
                <p className="truncate text-sm font-medium text-slate-800">{session.email}</p>
              </div>
            </div>
          </div>
        </>
      )}

    </div>
  );

  return (
    <div className="flex min-h-screen bg-slate-50 text-slate-800">
      <aside
        className={`sticky top-0 flex h-screen flex-shrink-0 flex-col overflow-hidden border-r border-slate-200/80 bg-white transition-[width] duration-300 ${
          open ? "w-64" : "w-20"
        }`}
      >
        {/* Brand + toggle */}
        {open ? (
          <div className="flex items-center gap-3 px-4 py-4">
            <div className="flex h-9 w-9 flex-shrink-0 items-center justify-center rounded-xl bg-brand-gradient shadow-sm shadow-blue-500/20">
              <BrandMark className="h-6 w-6 text-white" />
            </div>
            <span className="flex-1 truncate text-sm font-semibold text-slate-900">
              Sentihex
            </span>
            <button
              onClick={() => setOpen(false)}
              className="flex h-7 w-7 flex-shrink-0 items-center justify-center rounded-lg text-slate-400 transition-colors hover:bg-slate-100 hover:text-slate-700"
              aria-label={t.sidebarCollapse}
            >
              <PanelLeftClose className="h-4 w-4" />
            </button>
          </div>
        ) : (
          <div className="flex justify-center px-2 py-4">
            <button
              onClick={() => setOpen(true)}
              className="group relative flex h-9 w-9 items-center justify-center rounded-xl bg-brand-gradient shadow-sm shadow-blue-500/20 transition-colors hover:bg-blue-700"
              aria-label={t.sidebarExpand}
              title={t.sidebarOpen}
            >
              <BrandMark className="h-6 w-6 text-white transition-opacity duration-150 group-hover:opacity-0" />
              <PanelLeftOpen className="absolute h-5 w-5 text-white opacity-0 transition-opacity duration-150 group-hover:opacity-100" />
            </button>
          </div>
        )}

        {/* Nav */}
        <nav className="flex-1 space-y-1 px-3 py-2">
          {/* Eğitimlerim — tıklayınca altındaki eğitimler açılır/kapanır */}
          {open ? (
            <button
              type="button"
              onClick={() => setTrainingsOpen((v) => !v)}
              aria-expanded={trainingsOpen}
              className={`flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-sm transition-colors ${
                ["/trainings", "/dashboard", "/video", "/quiz", "/certificate"].some((p) => pathname.startsWith(p))
                  ? "font-medium text-blue-700"
                  : "text-slate-600 hover:bg-slate-100 hover:text-slate-900"
              }`}
            >
              <GraduationCap className="h-5 w-5 flex-shrink-0" />
              <span className="flex-1 text-left">{session.language === "EN" ? "My Trainings" : "Eğitimlerim"}</span>
              <ChevronDown className={`h-4 w-4 text-slate-400 transition-transform ${trainingsOpen ? "" : "-rotate-90"}`} />
            </button>
          ) : (
            <Link
              href="/dashboard"
              title={session.language === "EN" ? "My Trainings" : "Eğitimlerim"}
              className="flex items-center justify-center rounded-xl px-3 py-2.5 text-slate-600 hover:bg-slate-100"
            >
              <GraduationCap className="h-5 w-5 flex-shrink-0" />
            </Link>
          )}
          {open && trainingsOpen && (
            <div className="ml-4 space-y-0.5 border-l border-slate-200 pl-2">
              {trainings.map((tr) => {
                const active =
                  tr.href === "/dashboard"
                    ? ["/dashboard", "/video", "/quiz", "/certificate"].some((p) => pathname.startsWith(p))
                    : pathname === tr.href;
                return (
                  <Link
                    key={tr.id}
                    href={tr.href}
                    title={tr.title}
                    className={`flex items-center gap-2 rounded-lg px-2.5 py-2 text-[13px] transition-colors ${
                      active ? "bg-blue-50 font-medium text-blue-700" : "text-slate-600 hover:bg-slate-100 hover:text-slate-900"
                    }`}
                  >
                    {tr.status === "completed" ? (
                      <CheckCircle2 className="h-4 w-4 flex-shrink-0 text-green-500" />
                    ) : tr.status === "in_progress" ? (
                      <PlayCircle className="h-4 w-4 flex-shrink-0 text-blue-500" />
                    ) : (
                      <Circle className="h-4 w-4 flex-shrink-0 text-slate-300" />
                    )}
                    <span className="truncate">{tr.title}</span>
                  </Link>
                );
              })}
            </div>
          )}
          <Link
            href="/settings"
            className={`flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm transition-colors ${
              pathname === "/settings"
                ? "bg-blue-50 font-medium text-blue-700"
                : "text-slate-600 hover:bg-slate-100 hover:text-slate-900"
            } ${open ? "" : "justify-center"}`}
            title={t.navSettings}
          >
            <Settings className="h-5 w-5 flex-shrink-0" />
            {open && t.navSettings}
          </Link>
        </nav>

        {/* Bottom: profile trigger */}
        <div className="border-t border-slate-200/80 p-3">
          <button
            ref={triggerRef}
            onClick={openMenu}
            className={`flex w-full items-center gap-3 rounded-xl px-2 py-2 transition-colors hover:bg-slate-100 ${
              open ? "" : "justify-center"
            }`}
            title={open ? undefined : session.name}
          >
            <div className="flex h-9 w-9 flex-shrink-0 items-center justify-center rounded-full bg-blue-100 text-sm font-semibold text-blue-700 ring-1 ring-blue-200">
              {initial}
            </div>
            {open && (
              <>
                <div className="min-w-0 flex-1 text-left">
                  <p className="truncate text-sm font-medium text-slate-900">{session.name}</p>
                  <p className="truncate text-xs text-slate-500">{session.email}</p>
                </div>
                <ChevronRight className="h-4 w-4 flex-shrink-0 text-slate-300" />
              </>
            )}
          </button>
        </div>
      </aside>

      {/* Dropdown portal */}
      {profileOpen && typeof document !== "undefined" && createPortal(dropdown, document.body)}

      {/* Main */}
      <main className="flex min-w-0 flex-1 flex-col">{children}</main>
    </div>
  );
}
