'use client';

import React, { useState } from 'react';
import { Copy, Check, ShieldCheck, KeyRound, Globe, Monitor, Code2, Sparkles } from 'lucide-react';
import { AppShell } from '@/components/AppShell';
import { useApp } from '@/components/AppProvider';
import type { ThemePreference } from '@/lib/types';

function SettingsContent() {
  const {
    dict,
    lang,
    setLang,
    theme,
    setTheme,
    activeProject,
    projects,
    isFirebaseConfigured,
    showToast,
  } = useApp();
  const [copied, setCopied] = useState(false);

  const snippet = `<script async src="https://amex-seo.yanuarganipratamax.workers.dev/analytics.js" data-site="${activeProject?.domain || 'domainkamu.com'}"></script>`;

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(snippet);
      setCopied(true);
      showToast(dict.common.copied);
      setTimeout(() => setCopied(false), 2000);
    } catch {}
  };

  const integrations = [
    { name: 'Google Search Console', descId: 'Data klik, impresi, CTR, dan posisi kueri asli.', descEn: 'Real clicks, impressions, CTR, and query positions.', status: 'ready' },
    { name: 'Google PageSpeed Insights', descId: 'Skor Core Web Vitals (LCP, CLS, INP) langsung dari CrUX.', descEn: 'Live Core Web Vitals (LCP, CLS, INP) from CrUX.', status: 'ready' },
    { name: 'SerpApi / DataForSEO', descId: 'Volume pencarian Google & rank tracker real-time.', descEn: 'Live Google search volume and rank tracking.', status: 'ready' },
    { name: 'AMEX Realistic SEO Engine', descId: 'Mesin backend lokal untuk simulasi data lengkap & instan.', descEn: 'Built-in backend engine serving realistic SEO metrics.', status: 'active' },
  ];

  return (
    <div className="flex flex-col gap-6">
      <div>
        <h1 className="text-2xl sm:text-3xl font-semibold tracking-tight">{dict.settings.title}</h1>
        <p className="text-sm text-[var(--text-secondary)] mt-1">{dict.settings.subtitle}</p>
      </div>

      {/* 1-line Tracking Script */}
      <div className="bento-card p-5 sm:p-6 flex flex-col gap-4">
        <div className="flex items-start justify-between gap-3">
          <div>
            <h2 className="text-base font-semibold tracking-tight flex items-center gap-2">
              <Code2 className="w-4 h-4 text-[#0071e3]" />
              {dict.settings.trackingTitle}
            </h2>
            <p className="text-xs text-[var(--text-secondary)] mt-1">{dict.settings.trackingDesc}</p>
          </div>
          <button
            type="button"
            onClick={handleCopy}
            className="px-4 py-2 rounded-full text-xs font-medium bg-[#0071e3] text-white hover:bg-[#0077ed] inline-flex items-center gap-1.5 transition shrink-0"
          >
            {copied ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
            {copied ? dict.common.copied : dict.common.copy}
          </button>
        </div>
        <pre className="p-4 rounded-2xl bg-[var(--surface-subtle)] border border-[var(--border-hairline)] text-xs font-mono overflow-x-auto text-[var(--text-primary)]">
          <code>{snippet}</code>
        </pre>
      </div>

      {/* Firebase Auth Status & Appearance */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        <div className="lg:col-span-6 bento-card p-5 sm:p-6 flex flex-col gap-3">
          <h2 className="text-base font-semibold tracking-tight flex items-center gap-2">
            <ShieldCheck className="w-4 h-4 text-emerald-500" />
            {dict.settings.authTitle}
          </h2>
          <div
            className={`p-3.5 rounded-2xl text-xs leading-relaxed border ${
              isFirebaseConfigured
                ? 'bg-emerald-500/10 border-emerald-500/20 text-emerald-700 dark:text-emerald-300'
                : 'bg-amber-500/10 border-amber-500/20 text-amber-700 dark:text-amber-300'
            }`}
          >
            {isFirebaseConfigured ? dict.settings.authConfigured : dict.settings.authNotConfigured}
          </div>
          <div className="text-[11px] font-mono text-[var(--text-tertiary)] bg-[var(--surface-subtle)] p-3 rounded-xl">
            NEXT_PUBLIC_FIREBASE_API_KEY
            <br />
            NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN
            <br />
            NEXT_PUBLIC_FIREBASE_PROJECT_ID
            <br />
            NEXT_PUBLIC_FIREBASE_APP_ID
          </div>
        </div>

        <div className="lg:col-span-6 bento-card p-5 sm:p-6 flex flex-col gap-5">
          <h2 className="text-base font-semibold tracking-tight flex items-center gap-2">
            <Monitor className="w-4 h-4 text-[#0071e3]" />
            {dict.settings.appearanceTitle}
          </h2>

          {/* Theme 3-state selector */}
          <div className="flex flex-col gap-2">
            <span className="text-xs font-medium text-[var(--text-secondary)]">{dict.common.theme}</span>
            <div className="grid grid-cols-3 p-1 rounded-2xl bg-[var(--surface-subtle)] border border-[var(--border-hairline)]">
              {(['system', 'light', 'dark'] as ThemePreference[]).map((t) => (
                <button
                  key={t}
                  type="button"
                  onClick={() => setTheme(t)}
                  className={`py-2 rounded-xl text-xs font-medium transition ${
                    theme === t
                      ? 'bg-[var(--surface-elevated)] text-[var(--text-primary)] shadow-sm'
                      : 'text-[var(--text-secondary)]'
                  }`}
                >
                  {t === 'system'
                    ? dict.common.themeSystem
                    : t === 'light'
                    ? dict.common.themeLight
                    : dict.common.themeDark}
                </button>
              ))}
            </div>
          </div>

          {/* Language selector */}
          <div className="flex flex-col gap-2">
            <span className="text-xs font-medium text-[var(--text-secondary)] flex items-center gap-1.5">
              <Globe className="w-3.5 h-3.5" />
              {dict.common.language}
            </span>
            <div className="grid grid-cols-2 p-1 rounded-2xl bg-[var(--surface-subtle)] border border-[var(--border-hairline)]">
              {(['id', 'en'] as const).map((code) => (
                <button
                  key={code}
                  type="button"
                  onClick={() => setLang(code)}
                  className={`py-2 rounded-xl text-xs font-medium transition ${
                    lang === code
                      ? 'bg-[var(--surface-elevated)] text-[var(--text-primary)] shadow-sm'
                      : 'text-[var(--text-secondary)]'
                  }`}
                >
                  {code === 'id' ? 'Bahasa Indonesia' : 'English'}
                </button>
              ))}
            </div>
          </div>
        </div>
      </div>

      {/* API Integrations */}
      <div className="bento-card p-5 sm:p-6">
        <div className="mb-4">
          <h2 className="text-base font-semibold tracking-tight flex items-center gap-2">
            <KeyRound className="w-4 h-4 text-violet-500" />
            {dict.settings.integrationsTitle}
          </h2>
          <p className="text-xs text-[var(--text-secondary)] mt-1">{dict.settings.integrationsDesc}</p>
        </div>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
          {integrations.map((item) => (
            <div
              key={item.name}
              className="p-4 rounded-2xl bg-[var(--surface-subtle)] border border-[var(--border-hairline)] flex items-start justify-between gap-3"
            >
              <div>
                <div className="text-sm font-semibold flex items-center gap-1.5">
                  {item.status === 'active' && <Sparkles className="w-3.5 h-3.5 text-[#0071e3]" />}
                  {item.name}
                </div>
                <p className="text-xs text-[var(--text-secondary)] mt-1">
                  {lang === 'id' ? item.descId : item.descEn}
                </p>
              </div>
              <span
                className={`px-2.5 py-1 rounded-full text-[10px] font-semibold whitespace-nowrap ${
                  item.status === 'active'
                    ? 'bg-emerald-500/12 text-emerald-600 dark:text-emerald-400'
                    : 'bg-[var(--surface-elevated)] text-[var(--text-secondary)]'
                }`}
              >
                {item.status === 'active' ? dict.settings.connected : dict.settings.readyToConnect}
              </span>
            </div>
          ))}
        </div>
      </div>

      {/* Projects Overview */}
      <div className="bento-card p-5 sm:p-6">
        <h2 className="text-base font-semibold tracking-tight mb-4">{dict.settings.projectsTitle}</h2>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3.5">
          {projects.map((p) => (
            <div key={p.id} className="p-4 rounded-2xl bg-[var(--surface-subtle)] border border-[var(--border-hairline)]">
              <div className="font-semibold text-sm">{p.name}</div>
              <div className="text-xs text-[var(--text-tertiary)] font-mono mt-0.5">{p.domain}</div>
              <div className="flex items-center justify-between text-xs mt-3 pt-2 border-t border-[var(--border-hairline)] tabular-nums">
                <span>Health: <strong>{p.healthScore}%</strong></span>
                <span>{p.trackedKeywords} keywords</span>
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

export default function SettingsPage() {
  return (
    <AppShell>
      <SettingsContent />
    </AppShell>
  );
}
