'use client';

import React, { useState } from 'react';
import { useRouter } from 'next/navigation';
import { Sparkles, ArrowRight, Globe, ShieldCheck, BarChart3, Search } from 'lucide-react';
import { useApp } from '@/components/AppProvider';

export default function LoginPage() {
  const router = useRouter();
  const { dict, lang, setLang, signInEmail, signUpEmail, signInGoogle, signInDemo, isFirebaseConfigured } =
    useApp();

  const [tab, setTab] = useState<'signin' | 'signup'>('signin');
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setBusy(true);
    try {
      if (tab === 'signin') {
        await signInEmail(email, password);
      } else {
        await signUpEmail(name, email, password);
      }
      router.replace('/');
    } catch {
      setError(dict.login.errorAuth);
    } finally {
      setBusy(false);
    }
  };

  const handleGoogle = async () => {
    setError(null);
    setBusy(true);
    try {
      await signInGoogle();
      router.replace('/');
    } catch {
      setError(dict.login.errorAuth);
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="min-h-screen flex items-center justify-center p-4 sm:p-6">
      {/* Top right language toggle */}
      <div className="fixed top-5 right-5 flex items-center p-1 rounded-full glass-panel border border-[var(--border-hairline)]">
        <Globe className="w-3.5 h-3.5 text-[var(--text-tertiary)] ml-2 mr-1" />
        {(['id', 'en'] as const).map((code) => (
          <button
            key={code}
            type="button"
            onClick={() => setLang(code)}
            className={`px-2.5 py-1 rounded-full text-xs font-medium uppercase transition ${
              lang === code
                ? 'bg-[#0071e3] text-white'
                : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
            }`}
          >
            {code}
          </button>
        ))}
      </div>

      <div className="w-full max-w-[960px] grid grid-cols-1 lg:grid-cols-12 gap-5 items-stretch">
        {/* Left Bento Showcase */}
        <div className="hidden lg:flex lg:col-span-6 flex-col justify-between bento-card p-8">
          <div>
            <div className="inline-flex items-center gap-2.5 mb-8">
              <div className="w-10 h-10 rounded-2xl bg-gradient-to-br from-[#0071e3] to-[#409cff] flex items-center justify-center text-white shadow-md">
                <Sparkles className="w-5 h-5" />
              </div>
              <div>
                <div className="text-lg font-semibold tracking-tight">{dict.brand}</div>
                <div className="text-xs text-[var(--text-tertiary)]">{dict.brandTagline}</div>
              </div>
            </div>

            <h1 className="text-3xl font-semibold tracking-tight leading-[1.15] mb-4">
              {lang === 'id'
                ? 'Semua insight SEO dalam satu bento dashboard.'
                : 'Every SEO insight inside one bento dashboard.'}
            </h1>
            <p className="text-sm text-[var(--text-secondary)] leading-relaxed">
              {lang === 'id'
                ? 'Riset keyword & pertanyaan Google, analitik bebas cookie, rank tracker desktop/mobile, hingga audit teknis lengkap dengan solusi prioritas.'
                : 'Keyword & question discovery, cookie-free web analytics, desktop/mobile rank tracking, and automated site audits with prioritized fixes.'}
            </p>
          </div>

          <div className="grid grid-cols-3 gap-3 mt-8">
            <div className="p-4 rounded-2xl bg-[var(--surface-subtle)] border border-[var(--border-hairline)]">
              <Search className="w-4 h-4 text-[#0071e3] mb-2" />
              <div className="text-lg font-semibold tabular-nums">27.1K</div>
              <div className="text-[11px] text-[var(--text-tertiary)]">Keyword Vol</div>
            </div>
            <div className="p-4 rounded-2xl bg-[var(--surface-subtle)] border border-[var(--border-hairline)]">
              <BarChart3 className="w-4 h-4 text-emerald-500 mb-2" />
              <div className="text-lg font-semibold tabular-nums">9.4%</div>
              <div className="text-[11px] text-[var(--text-tertiary)]">AI Referrals</div>
            </div>
            <div className="p-4 rounded-2xl bg-[var(--surface-subtle)] border border-[var(--border-hairline)]">
              <ShieldCheck className="w-4 h-4 text-violet-500 mb-2" />
              <div className="text-lg font-semibold tabular-nums">84%</div>
              <div className="text-[11px] text-[var(--text-tertiary)]">Health Score</div>
            </div>
          </div>
        </div>

        {/* Right Auth Card */}
        <div className="lg:col-span-6 bento-card p-6 sm:p-8 flex flex-col justify-center">
          <div className="flex lg:hidden items-center gap-2.5 mb-6">
            <div className="w-9 h-9 rounded-2xl bg-gradient-to-br from-[#0071e3] to-[#409cff] flex items-center justify-center text-white">
              <Sparkles className="w-4 h-4" />
            </div>
            <span className="text-base font-semibold tracking-tight">{dict.brand}</span>
          </div>

          <h2 className="text-2xl font-semibold tracking-tight mb-1">{dict.login.welcome}</h2>
          <p className="text-sm text-[var(--text-secondary)] mb-6">{dict.login.subtitle}</p>

          {/* Segmented Tab */}
          <div className="grid grid-cols-2 p-1 rounded-2xl bg-[var(--surface-subtle)] mb-5">
            {(['signin', 'signup'] as const).map((t) => (
              <button
                key={t}
                type="button"
                onClick={() => setTab(t)}
                className={`py-2 rounded-xl text-sm font-medium transition ${
                  tab === t
                    ? 'bg-[var(--surface-elevated)] text-[var(--text-primary)] shadow-sm'
                    : 'text-[var(--text-secondary)]'
                }`}
              >
                {t === 'signin' ? dict.login.signInTab : dict.login.signUpTab}
              </button>
            ))}
          </div>

          <form onSubmit={handleSubmit} className="flex flex-col gap-3.5">
            {tab === 'signup' && (
              <div>
                <label className="block text-xs font-medium text-[var(--text-secondary)] mb-1">
                  {dict.login.name}
                </label>
                <input
                  type="text"
                  required
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="Yanuar"
                  className="w-full px-4 py-2.5 rounded-xl bg-[var(--surface-subtle)] border border-[var(--border-hairline)] text-sm focus:outline-none focus:ring-2 focus:ring-[#0071e3]"
                />
              </div>
            )}
            <div>
              <label className="block text-xs font-medium text-[var(--text-secondary)] mb-1">
                {dict.login.email}
              </label>
              <input
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="nama@domain.com"
                className="w-full px-4 py-2.5 rounded-xl bg-[var(--surface-subtle)] border border-[var(--border-hairline)] text-sm focus:outline-none focus:ring-2 focus:ring-[#0071e3]"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-[var(--text-secondary)] mb-1">
                {dict.login.password}
              </label>
              <input
                type="password"
                required
                minLength={6}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="••••••••"
                className="w-full px-4 py-2.5 rounded-xl bg-[var(--surface-subtle)] border border-[var(--border-hairline)] text-sm focus:outline-none focus:ring-2 focus:ring-[#0071e3]"
              />
            </div>

            {error && <p className="text-xs text-rose-500 font-medium">{error}</p>}

            <button
              type="submit"
              disabled={busy}
              className="mt-1 w-full py-2.5 rounded-full bg-[#0071e3] hover:bg-[#0077ed] text-white text-sm font-medium transition flex items-center justify-center gap-2 disabled:opacity-60"
            >
              {tab === 'signin' ? dict.login.signInBtn : dict.login.signUpBtn}
              <ArrowRight className="w-4 h-4" />
            </button>
          </form>

          <div className="my-4 flex items-center gap-3 text-xs text-[var(--text-tertiary)]">
            <span className="flex-1 h-px bg-[var(--border-hairline)]" />
            {dict.login.or}
            <span className="flex-1 h-px bg-[var(--border-hairline)]" />
          </div>

          <div className="flex flex-col gap-2.5">
            <button
              type="button"
              disabled={busy}
              onClick={handleGoogle}
              className="w-full py-2.5 rounded-full bg-[var(--surface-elevated)] hover:bg-[var(--surface-subtle)] border border-[var(--border-hairline)] text-sm font-medium transition"
            >
              {dict.login.googleBtn}
            </button>
            <button
              type="button"
              onClick={() => {
                signInDemo('Yanuar');
                router.replace('/');
              }}
              className="w-full py-2.5 rounded-full bg-[var(--accent-soft)] text-[var(--accent-text)] hover:opacity-90 text-sm font-medium transition"
            >
              {dict.login.demoBtn}
            </button>
          </div>

          <p className="mt-4 text-[11px] text-[var(--text-tertiary)] leading-relaxed text-center">
            {isFirebaseConfigured ? dict.settings.authConfigured : dict.login.demoHint}
          </p>
        </div>
      </div>
    </div>
  );
}
