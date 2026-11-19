"use client";

import { useState, useRef, useEffect } from "react";
import { createPortal } from "react-dom";
import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  Shield,
  LayoutDashboard,
  Building2,
  Users,
  BarChart3,
  FileQuestion,
  Target,
  History,
  Settings,
  LogOut,
  PanelLeftClose,
  PanelLeftOpen,
  User,
  Mail,
  ChevronRight,
  ChevronLeft,
  FolderOpen,
  GraduationCap,
  ChevronDown,
} from "lucide-react";
import { logout } from "@/lib/actions/auth";
import { getT } from "@/lib/i18n";
import type { SessionPayload } from "@/lib/session";
import type { Role } from "@/generated/prisma/client";

type MenuSection = "main" | "profile";

type NavChild = { key: string; href: string; label: string; prefix?: boolean };
type NavItem = {
  href: string;
  icon: React.ComponentType<{ className?: string }>;
  label: string;
  exact: boolean;
  children?: NavChild[];
  /** Grup başlığına tıklanınca açılacak sayfa (yoksa başlık yalnızca aç/kapa yapar) */
  headerHref?: string;
};

function getVisibleNavItems(role: Role, t: ReturnType<typeof getT>): NavItem[] {
  const all: NavItem[] = [
    { href: "/admin", icon: LayoutDashboard, label: t.adminOverviewNav, exact: true },
    { href: "/admin/companies", icon: Building2, label: t.adminCompaniesNav, exact: false },
    { href: "/admin/users", icon: Users, label: t.adminUsersNav, exact: false },
    { href: "/admin/reports", icon: BarChart3, label: t.adminReportsNav, exact: false },
    { href: "/admin/trainings", icon: GraduationCap, label: t.adminTrainingsNav, exact: false },
    { href: "/admin/quiz", icon: FileQuestion, label: t.adminQuizNav, exact: false },
    // Simülasyonlar: aç/kapa grup — altında simülasyon türleri (şimdilik Phishing Testi)
    {
      href: "/admin/simulations",
      icon: Target,
      label: t.adminSimulationsGroup,
      exact: false,
      headerHref: "/admin/simulations/overview",
      children: [{ key: "phishing", href: "/admin/simulations", label: t.adminSimNav, prefix: true }],
    },
    { href: "/admin/audit", icon: History, label: t.adminAuditNav, exact: false },
    { href: "/admin/settings", icon: Settings, label: t.adminSettingsNav, exact: false },
  ];
  if (role === "FOUNDER") return all;
  // ADMIN: only dashboard + users
  return all.slice(0, 1).concat(all.slice(2, 3));
}

/**
 * Sol panelde aç/kapa menü grubu (Simülasyonlar, Departmanlar). Varsayılan kapalı;
 * grubun bir sayfasındayken açık başlar.
 */
function NavGroup({
  icon: Icon,
  label,
  items,
  activePrefix,
  pathname,
  sidebarOpen,
  headerHref,
}: {
  icon: React.ComponentType<{ className?: string }>;
  label: string;
  items: NavChild[];
  activePrefix: string;
  pathname: string;
  sidebarOpen: boolean;
  headerHref?: string;
}) {
  const inGroup = pathname.startsWith(activePrefix);
  const [expanded, setExpanded] = useState(inGroup);
  const headerActive = !!headerHref && pathname.startsWith(headerHref);

  // Başlık bir sayfaya gidiyorsa: başlık link (sayfayı açar + grubu açar), ok ayrı aç/kapa
  if (headerHref) {
    return (
      <div>
        <div
          className={`flex items-center rounded-xl text-sm transition-colors ${
            headerActive ? "bg-blue-50 font-medium text-blue-700" : "text-slate-600 hover:bg-slate-100 hover:text-slate-900"
          }`}
        >
          <Link
            href={headerHref}
            onClick={() => setExpanded(true)}
            title={label}
            className={`flex flex-1 items-center gap-3 px-3 py-2.5 ${sidebarOpen ? "" : "justify-center"}`}
          >
            <Icon className="h-5 w-5 flex-shrink-0" />
            {sidebarOpen && <span className="flex-1 text-left">{label}</span>}
          </Link>
          {sidebarOpen && (
            <button
              type="button"
              onClick={() => setExpanded((v) => !v)}
              aria-expanded={expanded}
              aria-label={label}
              className="mr-1 rounded-lg p-1.5 text-slate-400 hover:bg-slate-200/60 hover:text-slate-700"
            >
              <ChevronDown className={`h-4 w-4 transition-transform ${expanded ? "rotate-180" : ""}`} />
            </button>
          )}
        </div>
        {expanded && (
          <div className={sidebarOpen ? "ml-4 mt-0.5 space-y-0.5 border-l border-slate-200 pl-2" : "mt-0.5 space-y-0.5"}>
            {items.map((item) => {
              const active = item.prefix
                ? pathname.startsWith(item.href) && !pathname.startsWith(headerHref)
                : pathname === item.href;
              return (
                <Link
                  key={item.key}
                  href={item.href}
                  title={item.label}
                  className={`flex items-center gap-3 rounded-xl px-3 py-2 text-sm transition-colors ${
                    active ? "bg-blue-50 font-medium text-blue-700" : "text-slate-600 hover:bg-slate-100 hover:text-slate-900"
                  } ${sidebarOpen ? "" : "justify-center"}`}
                >
                  <FolderOpen className="h-4 w-4 flex-shrink-0" />
                  {sidebarOpen && <span className="truncate">{item.label}</span>}
                </Link>
              );
            })}
          </div>
        )}
      </div>
    );
  }

  return (
    <div>
      <button
        type="button"
        onClick={() => setExpanded((v) => !v)}
        aria-expanded={expanded}
        title={label}
        className={`flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-sm transition-colors ${
          inGroup && !expanded
            ? "bg-blue-50 font-medium text-blue-700"
            : "text-slate-600 hover:bg-slate-100 hover:text-slate-900"
        } ${sidebarOpen ? "" : "justify-center"}`}
      >
        <Icon className="h-5 w-5 flex-shrink-0" />
        {sidebarOpen && (
          <>
            <span className="flex-1 text-left">{label}</span>
            <ChevronDown className={`h-4 w-4 text-slate-400 transition-transform ${expanded ? "rotate-180" : ""}`} />
          </>
        )}
      </button>
      {expanded && (
        <div className={sidebarOpen ? "ml-4 mt-0.5 space-y-0.5 border-l border-slate-200 pl-2" : "mt-0.5 space-y-0.5"}>
          {items.map((item) => {
            const active = item.prefix ? pathname.startsWith(item.href) : pathname === item.href;
            return (
              <Link
                key={item.key}
                href={item.href}
                title={item.label}
                className={`flex items-center gap-3 rounded-xl px-3 py-2 text-sm transition-colors ${
                  active ? "bg-blue-50 font-medium text-blue-700" : "text-slate-600 hover:bg-slate-100 hover:text-slate-900"
                } ${sidebarOpen ? "" : "justify-center"}`}
              >
                <FolderOpen className="h-4 w-4 flex-shrink-0" />
                {sidebarOpen && <span className="truncate">{item.label}</span>}
              </Link>
            );
          })}
        </div>
      )}
    </div>
  );
}

export default function AdminShell({
  session,
  children,
}: {
  session: SessionPayload;
  children: React.ReactNode;
}) {
  const t = getT(session.language);
  const navItems = getVisibleNavItems(session.role, t);
  const roleLabel = session.role === "FOUNDER" ? t.roleFounder : session.role === "ADMIN" ? t.roleAdmin : t.roleUser;

  const [open, setOpen] = useState(true);
  const [profileOpen, setProfileOpen] = useState(false);
  const [section, setSection] = useState<MenuSection>("main");
  const [dropdownStyle, setDropdownStyle] = useState<React.CSSProperties>({});
  const triggerRef = useRef<HTMLButtonElement>(null);
  const dropdownRef = useRef<HTMLDivElement>(null);
  const pathname = usePathname();
  const initial = (session.name?.trim()?.[0] ?? "?").toLocaleUpperCase("tr-TR");

  useEffect(() => {
    function handleClickOutside(e: MouseEvent) {
      const target = e.target as Node;
      if (!triggerRef.current?.contains(target) && !dropdownRef.current?.contains(target)) {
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

  function isActive(item: (typeof navItems)[0]) {
    return item.exact ? pathname === item.href : pathname.startsWith(item.href);
  }

  const dropdown = (
    <div
      ref={dropdownRef}
      style={dropdownStyle}
      className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-xl shadow-slate-300/30"
    >
      {section === "main" && (
        <>
          <div className="flex items-center gap-3 border-b border-slate-100 p-4">
            <div className="flex h-10 w-10 flex-shrink-0 items-center justify-center rounded-full bg-blue-100 text-sm font-semibold text-blue-700 ring-2 ring-blue-200">
              {initial}
            </div>
            <div className="min-w-0 flex-1">
              <p className="truncate text-sm font-semibold text-slate-900">{session.name}</p>
              <span className="inline-block rounded-full bg-blue-100 px-2 py-0.5 text-xs font-medium text-blue-700">
                {roleLabel}
              </span>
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
                {t.adminLogout}
              </button>
            </form>
          </div>
        </>
      )}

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
            <div className="flex h-9 w-9 flex-shrink-0 items-center justify-center rounded-xl bg-blue-600 shadow-sm shadow-blue-500/20">
              <Shield className="h-5 w-5 text-white" />
            </div>
            <div className="min-w-0 flex-1">
              <p className="truncate text-sm font-semibold text-slate-900">Sentihex</p>
              <p className="text-xs text-slate-400">{t.adminPanel}</p>
            </div>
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
              className="group relative flex h-9 w-9 items-center justify-center rounded-xl bg-blue-600 shadow-sm shadow-blue-500/20 transition-colors hover:bg-blue-700"
              aria-label={t.sidebarExpand}
              title={t.sidebarOpen}
            >
              <Shield className="h-5 w-5 text-white transition-opacity duration-150 group-hover:opacity-0" />
              <PanelLeftOpen className="absolute h-5 w-5 text-white opacity-0 transition-opacity duration-150 group-hover:opacity-100" />
            </button>
          </div>
        )}

        {/* Nav */}
        <nav className="flex-1 space-y-1 overflow-y-auto px-3 py-2">
          {navItems.map((item) => {
            if (item.children) {
              return (
                <NavGroup
                  key={item.href}
                  icon={item.icon}
                  label={item.label}
                  items={item.children}
                  activePrefix={item.href}
                  pathname={pathname}
                  sidebarOpen={open}
                  headerHref={item.headerHref}
                />
              );
            }
            const active = isActive(item);
            return (
              <Link
                key={item.href}
                href={item.href}
                title={item.label}
                className={`flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm transition-colors ${
                  active
                    ? "bg-blue-50 font-medium text-blue-700"
                    : "text-slate-600 hover:bg-slate-100 hover:text-slate-900"
                } ${open ? "" : "justify-center"}`}
              >
                <item.icon className="h-5 w-5 flex-shrink-0" />
                {open && item.label}
              </Link>
            );
          })}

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

      {profileOpen && typeof document !== "undefined" && createPortal(dropdown, document.body)}

      <main className="flex min-w-0 flex-1 flex-col overflow-auto">{children}</main>
    </div>
  );
}
