'use client';

import React, { useState } from 'react';
import { Copy, Check, Globe, Monitor, Code2, Mail } from 'lucide-react';
import { AppShell } from '@/components/AppShell';
import { useApp } from '@/components/AppProvider';
import { SUPPORT_EMAIL } from '@/lib/plans';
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
    showToast,
  } = useApp();
  const [copied, setCopied] = useState(false);

  const snippet = `<script async src="https://amexseo.my.id/analytics.js" data-site="${activeProject?.domain || 'domainkamu.com'}"></script>`;

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(snippet);
      setCopied(true);
      showToast(dict.common.copied);
      setTimeout(() => setCopied(false), 2000);
    } catch {}
  };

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

      {/* Appearance & Language */}
      <div className="bento-card p-5 sm:p-6 flex flex-col gap-5">
        <h2 className="text-base font-semibold tracking-tight flex items-center gap-2">
          <Monitor className="w-4 h-4 text-[#0071e3]" />
          {dict.settings.appearanceTitle}
        </h2>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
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

      {/* Projects Overview */}
      <div className="bento-card p-5 sm:p-6">
        <h2 className="text-base font-semibold tracking-tight mb-4">{dict.settings.projectsTitle}</h2>
        {projects.length === 0 ? (
          <p className="text-sm text-[var(--text-tertiary)]">
            {lang === 'id'
              ? 'Belum ada proyek. Tambahkan website Anda lewat menu Proyek di sidebar.'
              : 'No projects yet. Add your website from the Project menu in the sidebar.'}
          </p>
        ) : (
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
        )}
      </div>
      {/* Customer Support */}
      <div className="bento-card p-5 sm:p-6 flex flex-wrap items-center justify-between gap-4">
        <div className="flex items-start gap-3">
          <div className="w-10 h-10 rounded-2xl bg-[var(--accent-soft)] text-[var(--accent-text)] flex items-center justify-center shrink-0">
            <Mail className="w-4 h-4" />
          </div>
          <div>
            <h2 className="text-base font-semibold tracking-tight">
              {lang === 'id' ? 'Customer Support (CS)' : 'Customer Support'}
            </h2>
            <p className="text-xs text-[var(--text-secondary)] mt-0.5">
              {lang === 'id'
                ? 'Ada pertanyaan seputar akun, audit SEO, atau billing? Hubungi tim kami.'
                : 'Questions about your account, live audits, or billing? Contact our team.'}
            </p>
          </div>
        </div>
        <a
          href={`mailto:${SUPPORT_EMAIL}?subject=${encodeURIComponent('Bantuan AMEX SEO')}`}
          className="px-5 py-2.5 rounded-full text-xs font-medium bg-[#0071e3] hover:bg-[#0077ed] text-white inline-flex items-center gap-1.5 transition"
        >
          <Mail className="w-3.5 h-3.5" />
          {SUPPORT_EMAIL}
        </a>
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
