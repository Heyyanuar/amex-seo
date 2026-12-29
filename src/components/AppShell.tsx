'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import {
  LayoutGrid,
  Search,
  PenLine,
  BarChart3,
  TrendingUp,
  ShieldCheck,
  FileText,
  Settings,
  KeyRound,
  CreditCard,
  Crown,
  LogOut,
  Moon,
  Sun,
  Globe,
  Plus,
  Menu,
  X,
  ChevronDown,
  Sparkles,
  Bell,
  CheckCheck,
} from 'lucide-react';
import { useApp } from './AppProvider';
import { isSuperadminEmail } from '@/lib/admin';

export function AppShell({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const router = useRouter();
  const {
    user,
    authReady,
    dict,
    lang,
    setLang,
    theme,
    toggleThemeQuick,
    projects,
    activeProject,
    setActiveProjectId,
    createProject,
    signOut,
    showToast,
  } = useApp();

  const [mobileOpen, setMobileOpen] = useState(false);
  const [projectMenuOpen, setProjectMenuOpen] = useState(false);
  const [newProjModal, setNewProjModal] = useState(false);
  const [projName, setProjName] = useState('');
  const [projDomain, setProjDomain] = useState('');
  const [alertsOpen, setAlertsOpen] = useState(false);
  const [unreadAlerts, setUnreadAlerts] = useState(0);
  const [alerts, setAlerts] = useState<
    { id: string; domain: string; severity: string; title: string; message: string; isRead: boolean; createdAt: string }[]
  >([]);

  React.useEffect(() => {
    if (!user) return;
    fetch('/api/alerts')
      .then((r) => r.json())
      .then((d) => {
        setAlerts(d.alerts || []);
        setUnreadAlerts(Number(d.unread || 0));
      })
      .catch(() => {});
  }, [user, pathname]);

  const markAllAlertsRead = async () => {
    await fetch('/api/alerts', {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ markAll: true }),
    });
    setAlerts((prev) => prev.map((a) => ({ ...a, isRead: true })));
    setUnreadAlerts(0);
  };

  if (!authReady) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="flex flex-col items-center gap-3">
          <div className="w-10 h-10 rounded-2xl bg-[#0071e3] flex items-center justify-center text-white shadow-lg">
            <Sparkles className="w-5 h-5" />
          </div>
          <p className="text-sm text-[var(--text-secondary)]">{dict.common.loading}</p>
        </div>
      </div>
    );
  }

  if (!user) {
    if (typeof window !== 'undefined') {
      router.replace('/login');
    }
    return null;
  }

  const navItems = [
    { href: '/', label: dict.nav.dashboard, icon: LayoutGrid },
    { href: '/keywords', label: dict.nav.keywords, icon: Search },
    { href: '/content-optimizer', label: 'Content Optimizer', icon: PenLine },
    { href: '/analytics', label: dict.nav.analytics, icon: BarChart3 },
    { href: '/rank-tracker', label: dict.nav.rankTracker, icon: TrendingUp },
    { href: '/site-audit', label: dict.nav.siteAudit, icon: ShieldCheck },
    { href: '/reports', label: 'Reports', icon: FileText },
    { href: '/billing', label: 'Billing', icon: CreditCard },
    ...(isSuperadminEmail(user.email)
      ? [
          { href: '/developers', label: 'API Keys', icon: KeyRound },
          { href: '/admin', label: 'Superadmin', icon: Crown },
        ]
      : []),
    { href: '/settings', label: dict.nav.settings, icon: Settings },
  ];

  const handleCreateProject = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!projName.trim() || !projDomain.trim()) return;
    try {
      const domainClean = projDomain.trim().replace(/^https?:\/\//i, '').replace(/\/.*$/, '');
      await createProject({ name: projName, domain: domainClean });
      // Auto-scan the newly added domain in the background (Live Crawler + Google PageSpeed)
      fetch('/api/audit-live', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ url: `https://${domainClean}`, withPageSpeed: true, strategy: 'mobile' }),
      }).catch(() => {});
      setProjName('');
      setProjDomain('');
      setNewProjModal(false);
      setProjectMenuOpen(false);
      showToast(
        lang === 'id'
          ? 'Proyek disimpan! Live Audit sedang berjalan otomatis...'
          : 'Project saved! Running Live Audit automatically...'
      );
    } catch (err) {
      showToast(err instanceof Error ? err.message : lang === 'id' ? 'Gagal menambah proyek.' : 'Failed to add project.');
    }
  };

  const prefersDark =
    typeof window !== 'undefined' && window.matchMedia('(prefers-color-scheme: dark)').matches;
  const isDark = theme === 'dark' || (theme === 'system' && prefersDark);

  const SidebarContent = (
    <div className="flex flex-col h-full p-4 gap-5">
      {/* Brand */}
      <Link href="/" className="flex items-center gap-3 px-2 py-1" onClick={() => setMobileOpen(false)}>
        <img
          src="/logo.jpg"
          alt="AMEX SEO"
          className="w-9 h-9 rounded-2xl object-cover shadow-sm shrink-0"
        />
        <div className="min-w-0">
          <div className="text-[15px] font-semibold tracking-tight leading-tight text-[var(--text-primary)]">
            {dict.brand}
          </div>
          <div className="text-[11px] text-[var(--text-tertiary)] truncate">{dict.brandTagline}</div>
        </div>
      </Link>

      {/* Project Switcher */}
      <div className="relative">
        <button
          type="button"
          onClick={() => setProjectMenuOpen((v) => !v)}
          className="w-full flex items-center justify-between gap-2 px-3 py-2.5 rounded-2xl bg-[var(--surface-subtle)] hover:bg-[var(--surface-hover)] border border-[var(--border-hairline)] transition text-left"
        >
          <div className="min-w-0">
            <div className="text-[10px] uppercase tracking-wider text-[var(--text-tertiary)] font-medium">
              {dict.common.project}
            </div>
            <div className="text-sm font-medium text-[var(--text-primary)] truncate">
              {activeProject ? activeProject.domain : lang === 'id' ? 'Belum ada proyek' : 'No project yet'}
            </div>
          </div>
          <ChevronDown className="w-4 h-4 text-[var(--text-tertiary)] shrink-0" />
        </button>

        {projectMenuOpen && (
          <div className="absolute left-0 right-0 mt-2 z-40 rounded-2xl bg-[var(--surface-elevated)] border border-[var(--border-hairline)] shadow-xl p-1.5">
            {projects.map((p) => (
              <button
                key={p.id}
                type="button"
                onClick={() => {
                  setActiveProjectId(p.id);
                  setProjectMenuOpen(false);
                }}
                className={`w-full flex items-center justify-between px-3 py-2 rounded-xl text-left text-sm transition ${
                  p.id === activeProject?.id
                    ? 'bg-[var(--accent-soft)] text-[var(--accent-text)] font-medium'
                    : 'hover:bg-[var(--surface-subtle)] text-[var(--text-primary)]'
                }`}
              >
                <div className="min-w-0">
                  <div className="truncate">{p.name}</div>
                  <div className="text-[11px] opacity-70 truncate">{p.domain}</div>
                </div>
                <span className="text-[11px] tabular-nums font-medium">{p.healthScore}%</span>
              </button>
            ))}
            <button
              type="button"
              onClick={() => {
                setProjectMenuOpen(false);
                setNewProjModal(true);
              }}
              className="w-full mt-1 flex items-center gap-2 px-3 py-2 rounded-xl text-sm text-[var(--accent-text)] hover:bg-[var(--accent-soft)] transition font-medium"
            >
              <Plus className="w-4 h-4" />
              {dict.common.addProject}
            </button>
          </div>
        )}
      </div>

      {/* Navigation */}
      <nav className="flex flex-col gap-1 flex-1" aria-label="Main navigation">
        {navItems.map((item) => {
          const Icon = item.icon;
          const active = pathname === item.href;
          return (
            <Link
              key={item.href}
              href={item.href}
              onClick={() => setMobileOpen(false)}
              className={`flex items-center gap-3 px-3.5 py-2.5 rounded-2xl text-[14px] transition ${
                active
                  ? 'bg-[#0071e3] text-white font-medium shadow-sm'
                  : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)] hover:bg-[var(--surface-subtle)]'
              }`}
            >
              <Icon className="w-[18px] h-[18px] shrink-0" />
              <span className="truncate">{item.label}</span>
            </Link>
          );
        })}
      </nav>

      {/* Footer user */}
      <div className="flex flex-col gap-3 pt-3 border-t border-[var(--border-hairline)]">
        <div className="flex items-center justify-between gap-2 px-2">
          <div className="flex items-center gap-2.5 min-w-0">
            <div className="w-8 h-8 rounded-full bg-gradient-to-br from-slate-700 to-slate-900 dark:from-slate-200 dark:to-slate-400 text-white dark:text-slate-900 flex items-center justify-center text-xs font-semibold shrink-0">
              {user.displayName.charAt(0).toUpperCase()}
            </div>
            <div className="min-w-0">
              <div className="text-xs font-medium text-[var(--text-primary)] truncate">
                {user.displayName}
              </div>
              <div className="text-[11px] text-[var(--text-tertiary)] truncate">{user.email}</div>
            </div>
          </div>
          <button
            type="button"
            onClick={async () => {
              await signOut();
              router.replace('/login');
            }}
            title={dict.common.signOut}
            aria-label={dict.common.signOut}
            className="p-2 rounded-xl text-[var(--text-secondary)] hover:text-rose-500 hover:bg-rose-500/10 transition shrink-0"
          >
            <LogOut className="w-4 h-4" />
          </button>
        </div>
      </div>
    </div>
  );

  return (
    <div className="min-h-screen flex">
      {/* Desktop Sidebar */}
      <aside className="hidden lg:block w-[258px] shrink-0 sticky top-0 h-screen glass-panel border-r border-[var(--border-hairline)]">
        {SidebarContent}
      </aside>

      {/* Mobile Drawer */}
      {mobileOpen && (
        <div className="fixed inset-0 z-50 lg:hidden flex">
          <div
            className="fixed inset-0 bg-black/40 backdrop-blur-sm"
            onClick={() => setMobileOpen(false)}
          />
          <aside className="relative w-[270px] max-w-[85vw] h-full bg-[var(--surface-elevated)] border-r border-[var(--border-hairline)] z-10">
            <button
              type="button"
              onClick={() => setMobileOpen(false)}
              className="absolute top-4 right-4 p-2 rounded-full hover:bg-[var(--surface-subtle)]"
              aria-label="Close menu"
            >
              <X className="w-4 h-4" />
            </button>
            {SidebarContent}
          </aside>
        </div>
      )}

      {/* Main Content */}
      <div className="flex-1 flex flex-col min-w-0">
        {/* Top Slim Glass Bar */}
        <header className="sticky top-0 z-30 h-16 px-4 sm:px-6 lg:px-8 flex items-center justify-between gap-3 glass-panel border-b border-[var(--border-hairline)]">
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              onClick={() => setMobileOpen(true)}
              className="lg:hidden p-2 rounded-xl hover:bg-[var(--surface-subtle)] text-[var(--text-primary)]"
              aria-label="Open menu"
            >
              <Menu className="w-5 h-5" />
            </button>
            <div className="hidden sm:flex items-center gap-2 text-xs text-[var(--text-secondary)] truncate">
              <span className="font-medium text-[var(--text-primary)]">
                {activeProject ? activeProject.name : dict.brand}
              </span>
              {activeProject && (
                <>
                  <span className="opacity-40">/</span>
                  <span className="truncate">{activeProject.domain}</span>
                </>
              )}
            </div>
          </div>

          <div className="flex items-center gap-2">
            {/* Language Switcher Pill */}
            <div
              className="flex items-center p-1 rounded-full bg-[var(--surface-subtle)] border border-[var(--border-hairline)]"
              role="group"
              aria-label={dict.common.language}
            >
              <Globe className="w-3.5 h-3.5 text-[var(--text-tertiary)] ml-2 mr-1 hidden sm:block" />
              {(['id', 'en'] as const).map((code) => (
                <button
                  key={code}
                  type="button"
                  onClick={() => setLang(code)}
                  className={`px-2.5 py-1 rounded-full text-xs font-medium uppercase transition ${
                    lang === code
                      ? 'bg-[var(--surface-elevated)] text-[var(--text-primary)] shadow-sm'
                      : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
                  }`}
                >
                  {code}
                </button>
              ))}
            </div>

            {/* Notification Bell Dropdown */}
            <div className="relative">
              <button
                type="button"
                onClick={() => setAlertsOpen((v) => !v)}
                aria-label="Notifications"
                className="relative p-2 rounded-full bg-[var(--surface-subtle)] hover:bg-[var(--surface-hover)] border border-[var(--border-hairline)] text-[var(--text-primary)] transition"
              >
                <Bell className="w-4 h-4" />
                {unreadAlerts > 0 && (
                  <span className="absolute -top-0.5 -right-0.5 min-w-[16px] h-4 px-1 rounded-full bg-rose-500 text-white text-[9px] font-bold flex items-center justify-center">
                    {unreadAlerts > 9 ? '9+' : unreadAlerts}
                  </span>
                )}
              </button>

              {alertsOpen && (
                <div className="absolute right-0 mt-2 w-[320px] sm:w-[360px] rounded-3xl bg-[var(--surface-elevated)] border border-[var(--border-hairline)] shadow-2xl p-4 z-50">
                  <div className="flex items-center justify-between mb-3">
                    <span className="text-sm font-semibold">
                      {lang === 'id' ? 'Notifikasi SEO' : 'SEO Alerts'}
                    </span>
                    {unreadAlerts > 0 && (
                      <button
                        type="button"
                        onClick={markAllAlertsRead}
                        className="text-[11px] font-medium text-[var(--accent-text)] inline-flex items-center gap-1 hover:underline"
                      >
                        <CheckCheck className="w-3.5 h-3.5" />
                        {lang === 'id' ? 'Tandai dibaca' : 'Mark all read'}
                      </button>
                    )}
                  </div>
                  <div className="flex flex-col gap-2 max-h-[300px] overflow-y-auto">
                    {alerts.length === 0 ? (
                      <p className="text-xs text-[var(--text-tertiary)] text-center py-6">
                        {lang === 'id'
                          ? 'Belum ada notifikasi. Jalankan Live Site Audit untuk menerima saran otomatis.'
                          : 'No alerts yet. Run a Live Site Audit to receive smart suggestions.'}
                      </p>
                    ) : (
                      alerts.slice(0, 10).map((a) => (
                        <div
                          key={a.id}
                          className={`p-3 rounded-2xl border border-[var(--border-hairline)] text-xs ${
                            a.isRead ? 'bg-[var(--surface-subtle)]/50 opacity-75' : 'bg-[var(--accent-soft)]'
                          }`}
                        >
                          <div className="font-semibold text-[var(--text-primary)]">{a.title}</div>
                          <p className="text-[11px] text-[var(--text-secondary)] mt-1 leading-relaxed">
                            {a.message}
                          </p>
                        </div>
                      ))
                    )}
                  </div>
                </div>
              )}
            </div>

            {/* Theme Quick Toggle */}
            <button
              type="button"
              onClick={toggleThemeQuick}
              aria-label={dict.common.theme}
              className="p-2 rounded-full bg-[var(--surface-subtle)] hover:bg-[var(--surface-hover)] border border-[var(--border-hairline)] text-[var(--text-primary)] transition"
            >
              {isDark ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />}
            </button>
          </div>
        </header>

        <main className="flex-1 p-4 sm:p-6 lg:p-8 max-w-[1440px] w-full mx-auto">
          {children}
        </main>
      </div>

      {/* Add Project Modal */}
      {newProjModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/40 backdrop-blur-sm">
          <div className="w-full max-w-md bento-card p-6 bg-[var(--surface-elevated)]">
            <div className="flex items-center justify-between mb-4">
              <h2 className="text-lg font-semibold tracking-tight">{dict.common.addProject}</h2>
              <button
                type="button"
                onClick={() => setNewProjModal(false)}
                className="p-1.5 rounded-full hover:bg-[var(--surface-subtle)]"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <form onSubmit={handleCreateProject} className="flex flex-col gap-4">
              <div>
                <label className="block text-xs font-medium text-[var(--text-secondary)] mb-1.5">
                  {dict.common.projectName}
                </label>
                <input
                  type="text"
                  required
                  value={projName}
                  onChange={(e) => setProjName(e.target.value)}
                  placeholder="Toko Online Saya"
                  className="w-full px-3.5 py-2.5 rounded-xl bg-[var(--surface-subtle)] border border-[var(--border-hairline)] text-sm focus:outline-none focus:ring-2 focus:ring-[#0071e3]"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-[var(--text-secondary)] mb-1.5">
                  {dict.common.domain}
                </label>
                <input
                  type="text"
                  required
                  value={projDomain}
                  onChange={(e) => setProjDomain(e.target.value)}
                  placeholder="tokosaya.id"
                  className="w-full px-3.5 py-2.5 rounded-xl bg-[var(--surface-subtle)] border border-[var(--border-hairline)] text-sm focus:outline-none focus:ring-2 focus:ring-[#0071e3]"
                />
              </div>
              <div className="flex justify-end gap-2 mt-2">
                <button
                  type="button"
                  onClick={() => setNewProjModal(false)}
                  className="px-4 py-2 rounded-full text-sm text-[var(--text-secondary)] hover:bg-[var(--surface-subtle)] transition"
                >
                  {dict.common.cancel}
                </button>
                <button
                  type="submit"
                  className="px-5 py-2 rounded-full text-sm font-medium bg-[#0071e3] text-white hover:bg-[#0077ed] transition"
                >
                  {dict.common.add}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
