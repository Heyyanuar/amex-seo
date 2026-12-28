'use client';

import React, { createContext, useCallback, useContext, useEffect, useState } from 'react';
import {
  createUserWithEmailAndPassword,
  onAuthStateChanged,
  signInWithEmailAndPassword,
  signInWithPopup,
  signOut as firebaseSignOut,
  updateProfile,
} from 'firebase/auth';
import Link from 'next/link';
import { Sparkles, X, ArrowRight, CheckCircle2 } from 'lucide-react';
import { auth, googleProvider, isFirebaseConfigured } from '@/lib/firebase';
import { isSuperadminEmail } from '@/lib/admin';
import { getPlanLimits, type PlanId } from '@/lib/plans';
import { getDict } from '@/lib/i18n';
import type { AuthUserProfile, Language, Project, ThemePreference } from '@/lib/types';

interface UpgradePrompt {
  reasonId: string;
  reasonEn: string;
}

interface AppContextValue {
  user: AuthUserProfile | null;
  authReady: boolean;
  isFirebaseConfigured: boolean;
  plan: PlanId;
  refreshPlan: () => Promise<void>;
  consumeDailyQuota: (kind: 'keyword' | 'audit') => boolean;
  openUpgradeModal: (reasonId: string, reasonEn: string) => void;
  closeUpgradeModal: () => void;
  signInEmail: (email: string, password: string) => Promise<void>;
  signUpEmail: (name: string, email: string, password: string) => Promise<void>;
  signInGoogle: () => Promise<void>;
  signOut: () => Promise<void>;
  lang: Language;
  setLang: (lang: Language) => void;
  dict: ReturnType<typeof getDict>;
  theme: ThemePreference;
  setTheme: (theme: ThemePreference) => void;
  toggleThemeQuick: () => void;
  projects: Project[];
  activeProject: Project | null;
  setActiveProjectId: (id: string) => void;
  refreshProjects: () => Promise<void>;
  createProject: (input: { name: string; domain: string; country?: string; industry?: string }) => Promise<void>;
  toast: string | null;
  showToast: (msg: string) => void;
}

const AppContext = createContext<AppContextValue | null>(null);

const LANG_KEY = 'amex_seo_lang';
const PROJECT_KEY = 'amex_seo_active_project';
const THEME_KEY = 'color-scheme';

function applyMetaScheme(pref: ThemePreference) {
  if (typeof document === 'undefined') return;
  const meta = document.querySelector('meta[name="color-scheme"]');
  if (meta) {
    meta.setAttribute('content', pref === 'system' ? 'light dark' : pref);
  }
}

export function AppProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<AuthUserProfile | null>(null);
  const [authReady, setAuthReady] = useState(false);
  const [lang, setLangState] = useState<Language>('id');
  const [theme, setThemeState] = useState<ThemePreference>('light');
  const [projects, setProjects] = useState<Project[]>([]);
  const [activeProjectId, setActiveProjectIdState] = useState<string>('');
  const [toast, setToast] = useState<string | null>(null);
  const [plan, setPlan] = useState<PlanId>('free');
  const [upgradePrompt, setUpgradePrompt] = useState<UpgradePrompt | null>(null);

  const openUpgradeModal = useCallback((reasonId: string, reasonEn: string) => {
    setUpgradePrompt({ reasonId, reasonEn });
  }, []);

  const closeUpgradeModal = useCallback(() => {
    setUpgradePrompt(null);
  }, []);

  const refreshPlan = useCallback(async () => {
    if (!user?.email) {
      setPlan('free');
      return;
    }
    try {
      const res = await fetch(`/api/billing/me?email=${encodeURIComponent(user.email)}`);
      if (!res.ok) return;
      const json = await res.json();
      const next: PlanId =
        json.plan === 'agency' ? 'agency' : json.plan === 'pro' ? 'pro' : 'free';
      setPlan(next);
    } catch {}
  }, [user?.email]);

  const consumeDailyQuota = useCallback(
    (kind: 'keyword' | 'audit'): boolean => {
      if (!user?.email || isSuperadminEmail(user.email)) return true;
      const limits = getPlanLimits(plan);
      const max = kind === 'keyword' ? limits.maxKeywordsPerDay : limits.maxAuditsPerDay;
      if (!Number.isFinite(max)) return true;

      const today = new Date().toISOString().slice(0, 10);
      const key = `amex_seo_quota_${kind}_${user.uid}`;
      try {
        const raw = localStorage.getItem(key);
        const parsed = raw ? (JSON.parse(raw) as { date: string; used: number }) : { date: today, used: 0 };
        const used = parsed.date === today ? parsed.used : 0;
        if (used >= max) {
          openUpgradeModal(
            kind === 'keyword'
              ? `Batas ${max} pencarian Keyword Explorer/hari pada paket ${plan.toUpperCase()} telah tercapai.`
              : `Batas ${max} Live Site Audit/hari pada paket ${plan.toUpperCase()} telah tercapai.`,
            kind === 'keyword'
              ? `You have reached the ${max}/day Keyword Explorer limit on the ${plan.toUpperCase()} plan.`
              : `You have reached the ${max}/day Live Site Audit limit on the ${plan.toUpperCase()} plan.`
          );
          return false;
        }
        localStorage.setItem(key, JSON.stringify({ date: today, used: used + 1 }));
        return true;
      } catch {
        return true;
      }
    },
    [user, plan, openUpgradeModal]
  );

  const showToast = useCallback((msg: string) => {
    setToast(msg);
    setTimeout(() => {
      setToast((prev) => (prev === msg ? null : prev));
    }, 2800);
  }, []);

  const setLang = useCallback((next: Language) => {
    setLangState(next);
    try {
      localStorage.setItem(LANG_KEY, next);
      document.documentElement.lang = next;
    } catch {}
  }, []);

  const setTheme = useCallback((pref: ThemePreference) => {
    setThemeState(pref);
    applyMetaScheme(pref);
    try {
      if (pref === 'system') {
        localStorage.removeItem(THEME_KEY);
      } else {
        localStorage.setItem(THEME_KEY, pref);
      }
    } catch {}
  }, []);

  const toggleThemeQuick = useCallback(() => {
    const prefersDark =
      typeof window !== 'undefined' && window.matchMedia('(prefers-color-scheme: dark)').matches;
    const currentlyDark = theme === 'dark' || (theme === 'system' && prefersDark);
    const target: 'light' | 'dark' = currentlyDark ? 'light' : 'dark';
    const matchesSystem = (target === 'dark') === prefersDark;
    setTheme(matchesSystem ? 'system' : target);
  }, [theme, setTheme]);

  const refreshProjects = useCallback(async () => {
    try {
      const res = await fetch('/api/projects');
      if (!res.ok) return;
      const data = await res.json();
      setProjects(data.projects || []);
    } catch {}
  }, []);

  const setActiveProjectId = useCallback((id: string) => {
    setActiveProjectIdState(id);
    try {
      localStorage.setItem(PROJECT_KEY, id);
    } catch {}
  }, []);

  const createProject = useCallback(
    async (input: { name: string; domain: string; country?: string; industry?: string }) => {
      const res = await fetch('/api/projects', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ ...input, ownerEmail: user?.email || null }),
      });
      const data = await res.json();
      if (!res.ok) {
        if (data?.code === 'LIMIT_REACHED') {
          openUpgradeModal(
            data.error ||
              `Batas ${data.limit} proyek untuk paket ${String(data.plan || 'free').toUpperCase()} telah tercapai.`,
            `You have reached the ${data.limit}-project limit on the ${String(data.plan || 'free').toUpperCase()} plan. Upgrade to Pro or Agency to add more websites.`
          );
        }
        throw new Error(data?.error || 'Failed to create project');
      }
      await refreshProjects();
      if (data.project?.id) {
        setActiveProjectId(data.project.id);
      }
    },
    [refreshProjects, setActiveProjectId, user?.email, openUpgradeModal]
  );

  // Hydrate preferences (default: clean Light theme + auto-detect language via Cloudflare CF-IPCountry)
  useEffect(() => {
    try {
      const savedLang = localStorage.getItem(LANG_KEY);
      if (savedLang === 'id' || savedLang === 'en') {
        setLangState(savedLang);
        document.documentElement.lang = savedLang;
      } else {
        fetch('/api/geo')
          .then((r) => r.json())
          .then((geo: { suggestedLang?: string }) => {
            const detected: Language = geo.suggestedLang === 'en' ? 'en' : 'id';
            setLangState(detected);
            document.documentElement.lang = detected;
          })
          .catch(() => {});
      }
      const savedTheme = localStorage.getItem(THEME_KEY);
      if (savedTheme === 'dark') {
        setThemeState('dark');
        applyMetaScheme('dark');
      } else {
        setThemeState('light');
        applyMetaScheme('light');
      }
      const savedProject = localStorage.getItem(PROJECT_KEY);
      if (savedProject) setActiveProjectIdState(savedProject);
    } catch {}

    const handleStorage = (e: StorageEvent) => {
      if (e.key === THEME_KEY) {
        const next = e.newValue === 'light' || e.newValue === 'dark' ? e.newValue : 'system';
        setThemeState(next);
        applyMetaScheme(next);
      }
    };
    window.addEventListener('storage', handleStorage);
    return () => window.removeEventListener('storage', handleStorage);
  }, []);

  // Load projects
  useEffect(() => {
    refreshProjects();
  }, [refreshProjects]);

  // Load active billing plan whenever user changes
  useEffect(() => {
    refreshPlan();
  }, [refreshPlan]);

  // Strict Firebase Auth listener (no demo fallback)
  useEffect(() => {
    if (!isFirebaseConfigured || !auth) {
      setUser(null);
      setAuthReady(true);
      return;
    }

    const unsub = onAuthStateChanged(auth, (fbUser) => {
      if (fbUser) {
        const profile: AuthUserProfile = {
          uid: fbUser.uid,
          email: fbUser.email || '',
          displayName: fbUser.displayName || fbUser.email?.split('@')[0] || 'User',
          photoURL: fbUser.photoURL,
          provider: 'firebase',
        };
        setUser(profile);
        fetch('/api/admin/sync-user', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            uid: profile.uid,
            email: profile.email,
            displayName: profile.displayName,
          }),
        }).catch(() => {});
      } else {
        setUser(null);
      }
      setAuthReady(true);
    });
    return () => unsub();
  }, []);

  const signInEmail = useCallback(async (email: string, password: string) => {
    if (!isFirebaseConfigured || !auth) {
      throw new Error('Firebase Auth is not configured.');
    }
    await signInWithEmailAndPassword(auth, email, password);
  }, []);

  const signUpEmail = useCallback(async (name: string, email: string, password: string) => {
    if (!isFirebaseConfigured || !auth) {
      throw new Error('Firebase Auth is not configured.');
    }
    const cred = await createUserWithEmailAndPassword(auth, email, password);
    await updateProfile(cred.user, { displayName: name });
    setUser({
      uid: cred.user.uid,
      email: cred.user.email || email,
      displayName: name,
      photoURL: cred.user.photoURL,
      provider: 'firebase',
    });
  }, []);

  const signInGoogle = useCallback(async () => {
    if (!isFirebaseConfigured || !auth || !googleProvider) {
      throw new Error('Firebase Auth is not configured.');
    }
    await signInWithPopup(auth, googleProvider);
  }, []);

  const signOut = useCallback(async () => {
    if (isFirebaseConfigured && auth) {
      await firebaseSignOut(auth);
    }
    setUser(null);
  }, []);

  const activeProject = projects.find((p) => p.id === activeProjectId) || projects[0] || null;
  const dict = getDict(lang);

  return (
    <AppContext.Provider
      value={{
        user,
        authReady,
        isFirebaseConfigured,
        plan,
        refreshPlan,
        consumeDailyQuota,
        openUpgradeModal,
        closeUpgradeModal,
        signInEmail,
        signUpEmail,
        signInGoogle,
        signOut,
        lang,
        setLang,
        dict,
        theme,
        setTheme,
        toggleThemeQuick,
        projects,
        activeProject,
        setActiveProjectId,
        refreshProjects,
        createProject,
        toast,
        showToast,
      }}
    >
      {children}
      {upgradePrompt && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/45 backdrop-blur-sm"
          role="dialog"
          aria-modal="true"
        >
          <div className="w-full max-w-md bento-card p-6 sm:p-7 bg-[var(--surface-elevated)] shadow-2xl relative">
            <button
              type="button"
              onClick={closeUpgradeModal}
              aria-label="Close"
              className="absolute top-4 right-4 p-1.5 rounded-full hover:bg-[var(--surface-subtle)] text-[var(--text-secondary)]"
            >
              <X className="w-4 h-4" />
            </button>
            <div className="w-11 h-11 rounded-2xl bg-[#0071e3]/12 text-[#0071e3] flex items-center justify-center mb-4">
              <Sparkles className="w-5 h-5" />
            </div>
            <h2 className="text-xl font-semibold tracking-tight">
              {lang === 'id' ? 'Upgrade ke Pro atau Agency' : 'Upgrade to Pro or Agency'}
            </h2>
            <p className="text-sm text-[var(--text-secondary)] mt-2 leading-relaxed">
              {lang === 'id' ? upgradePrompt.reasonId : upgradePrompt.reasonEn}
            </p>
            <div className="mt-4 p-4 rounded-2xl bg-[var(--surface-subtle)] border border-[var(--border-hairline)] flex flex-col gap-2 text-xs">
              <div className="flex items-center gap-2 font-medium">
                <CheckCircle2 className="w-3.5 h-3.5 text-emerald-500 shrink-0" />
                <span>
                  <strong>Pro (Rp99.000/bln):</strong>{' '}
                  {lang === 'id' ? '5 proyek, Keyword & Audit Unlimited' : '5 projects, Unlimited Keywords & Audits'}
                </span>
              </div>
              <div className="flex items-center gap-2 font-medium">
                <CheckCircle2 className="w-3.5 h-3.5 text-emerald-500 shrink-0" />
                <span>
                  <strong>Agency (Rp399.000/bln):</strong>{' '}
                  {lang === 'id' ? '25 proyek klien & prioritas support' : '25 client projects & priority support'}
                </span>
              </div>
            </div>
            <div className="mt-5 flex items-center justify-end gap-2">
              <button
                type="button"
                onClick={closeUpgradeModal}
                className="px-4 py-2 rounded-full text-xs font-medium text-[var(--text-secondary)] hover:bg-[var(--surface-subtle)] transition"
              >
                {lang === 'id' ? 'Nanti Saja' : 'Maybe Later'}
              </button>
              <Link
                href="/billing?plan=pro"
                onClick={closeUpgradeModal}
                className="px-5 py-2.5 rounded-full text-xs font-medium bg-[#0071e3] hover:bg-[#0077ed] text-white inline-flex items-center gap-1.5 shadow-sm transition"
              >
                {lang === 'id' ? 'Lihat Paket & Bayar' : 'View Plans & Upgrade'}
                <ArrowRight className="w-3.5 h-3.5" />
              </Link>
            </div>
          </div>
        </div>
      )}
      {toast && (
        <div
          role="status"
          aria-live="polite"
          className="fixed bottom-6 left-1/2 -translate-x-1/2 z-50 px-5 py-2.5 rounded-full glass-panel shadow-lg text-sm font-medium text-[var(--text-primary)] flex items-center gap-2 border border-[var(--border-hairline)]"
        >
          <span className="w-2 h-2 rounded-full bg-emerald-500" />
          {toast}
        </div>
      )}
    </AppContext.Provider>
  );
}

export function useApp() {
  const ctx = useContext(AppContext);
  if (!ctx) throw new Error('useApp must be used inside AppProvider');
  return ctx;
}
