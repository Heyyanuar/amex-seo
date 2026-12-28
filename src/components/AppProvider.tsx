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
import { auth, googleProvider, isFirebaseConfigured } from '@/lib/firebase';
import { getDict } from '@/lib/i18n';
import type { AuthUserProfile, Language, Project, ThemePreference } from '@/lib/types';

interface AppContextValue {
  user: AuthUserProfile | null;
  authReady: boolean;
  isFirebaseConfigured: boolean;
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
        throw new Error(data?.error || 'Failed to create project');
      }
      await refreshProjects();
      if (data.project?.id) {
        setActiveProjectId(data.project.id);
      }
    },
    [refreshProjects, setActiveProjectId, user?.email]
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
