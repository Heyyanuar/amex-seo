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
  signInDemo: (name?: string) => void;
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

const DEMO_USER_KEY = 'amex_seo_demo_user';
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
  const [theme, setThemeState] = useState<ThemePreference>('system');
  const [projects, setProjects] = useState<Project[]>([]);
  const [activeProjectId, setActiveProjectIdState] = useState<string>('proj-kasirku');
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
        body: JSON.stringify(input),
      });
      if (!res.ok) throw new Error('Failed to create project');
      const data = await res.json();
      await refreshProjects();
      if (data.project?.id) {
        setActiveProjectId(data.project.id);
      }
    },
    [refreshProjects, setActiveProjectId]
  );

  // Hydrate preferences
  useEffect(() => {
    try {
      const savedLang = localStorage.getItem(LANG_KEY);
      if (savedLang === 'id' || savedLang === 'en') {
        setLangState(savedLang);
        document.documentElement.lang = savedLang;
      }
      const savedTheme = localStorage.getItem(THEME_KEY);
      if (savedTheme === 'light' || savedTheme === 'dark') {
        setThemeState(savedTheme);
        applyMetaScheme(savedTheme);
      } else {
        setThemeState('system');
        applyMetaScheme('system');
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

  // Auth listener (Firebase Auth if configured, else local demo profile)
  useEffect(() => {
    if (isFirebaseConfigured && auth) {
      const unsub = onAuthStateChanged(auth, (fbUser) => {
        if (fbUser) {
          setUser({
            uid: fbUser.uid,
            email: fbUser.email || 'user@amexseo.id',
            displayName: fbUser.displayName || fbUser.email?.split('@')[0] || 'AMEX User',
            photoURL: fbUser.photoURL,
            provider: 'firebase',
          });
        } else {
          try {
            const rawDemo = localStorage.getItem(DEMO_USER_KEY);
            setUser(rawDemo ? JSON.parse(rawDemo) : null);
          } catch {
            setUser(null);
          }
        }
        setAuthReady(true);
      });
      return () => unsub();
    } else {
      try {
        const rawDemo = localStorage.getItem(DEMO_USER_KEY);
        if (rawDemo) {
          setUser(JSON.parse(rawDemo));
        } else {
          setUser(null);
        }
      } catch {
        setUser(null);
      }
      setAuthReady(true);
    }
  }, []);

  const signInDemo = useCallback((name?: string) => {
    const demo: AuthUserProfile = {
      uid: 'demo-amex-001',
      email: 'yanuar@amexseo.id',
      displayName: name || 'Yanuar',
      photoURL: null,
      provider: 'demo',
    };
    setUser(demo);
    try {
      localStorage.setItem(DEMO_USER_KEY, JSON.stringify(demo));
    } catch {}
  }, []);

  const signInEmail = useCallback(
    async (email: string, password: string) => {
      if (isFirebaseConfigured && auth) {
        await signInWithEmailAndPassword(auth, email, password);
        return;
      }
      const demo: AuthUserProfile = {
        uid: `demo-${Date.now()}`,
        email,
        displayName: email.split('@')[0] || 'User',
        photoURL: null,
        provider: 'demo',
      };
      setUser(demo);
      try {
        localStorage.setItem(DEMO_USER_KEY, JSON.stringify(demo));
      } catch {}
    },
    []
  );

  const signUpEmail = useCallback(
    async (name: string, email: string, password: string) => {
      if (isFirebaseConfigured && auth) {
        const cred = await createUserWithEmailAndPassword(auth, email, password);
        await updateProfile(cred.user, { displayName: name });
        setUser({
          uid: cred.user.uid,
          email: cred.user.email || email,
          displayName: name,
          photoURL: cred.user.photoURL,
          provider: 'firebase',
        });
        return;
      }
      const demo: AuthUserProfile = {
        uid: `demo-${Date.now()}`,
        email,
        displayName: name || email.split('@')[0] || 'User',
        photoURL: null,
        provider: 'demo',
      };
      setUser(demo);
      try {
        localStorage.setItem(DEMO_USER_KEY, JSON.stringify(demo));
      } catch {}
    },
    []
  );

  const signInGoogle = useCallback(async () => {
    if (isFirebaseConfigured && auth && googleProvider) {
      await signInWithPopup(auth, googleProvider);
      return;
    }
    signInDemo('Yanuar (Google Demo)');
  }, [signInDemo]);

  const signOut = useCallback(async () => {
    if (isFirebaseConfigured && auth && user?.provider === 'firebase') {
      await firebaseSignOut(auth);
    }
    try {
      localStorage.removeItem(DEMO_USER_KEY);
    } catch {}
    setUser(null);
  }, [user]);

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
        signInDemo,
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
