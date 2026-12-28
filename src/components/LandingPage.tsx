'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import {
  Sparkles,
  Search,
  ShieldCheck,
  BarChart3,
  TrendingUp,
  ChevronDown,
  Lock,
  ArrowRight,
  Globe,
  Sun,
  Moon,
  LayoutGrid,
  Bot,
  KeyRound,
  Activity,
  RefreshCw,
} from 'lucide-react';
import { useApp } from './AppProvider';
import { formatNumber } from '@/lib/export';
import type { FrequencyRating, KeywordResearchResponse, SiteIssue } from '@/lib/types';

const FREE_LIMIT_KEY = 'amex_seo_free_searches_v1';
const MAX_DAILY_FREE = 3;

interface LiveAuditPreview {
  url: string;
  status: number;
  ttfbMs: number;
  htmlSizeKb: number;
  healthScore: number;
  pageSpeed?: {
    strategy: string;
    performanceScore: number | null;
    seoScore: number | null;
    lcpMs: number | null;
    cls: number | null;
    inpMs: number | null;
    error?: string;
  } | null;
  signals: {
    title: string;
    titleLength: number;
    metaDescriptionLength: number;
    h1Count: number;
    totalLinks: number;
  };
  issues: SiteIssue[];
}

function RingGauge({
  value,
  color,
  size = 44,
}: {
  value: number;
  color: string;
  size?: number;
}) {
  const clamped = Math.max(0, Math.min(100, value));
  const r = 18;
  const circ = 2 * Math.PI * r;
  const offset = circ - (circ * clamped) / 100;
  return (
    <svg width={size} height={size} viewBox="0 0 44 44" className="-rotate-90 shrink-0">
      <circle cx="22" cy="22" r={r} fill="none" stroke="var(--surface-subtle)" strokeWidth="4.5" />
      <circle
        cx="22"
        cy="22"
        r={r}
        fill="none"
        stroke={color}
        strokeWidth="4.5"
        strokeLinecap="round"
        strokeDasharray={circ}
        strokeDashoffset={offset}
        className="transition-all duration-700"
      />
    </svg>
  );
}

function getRatingLabel(rating: FrequencyRating, lang: 'id' | 'en') {
  if (lang === 'en') {
    return rating === 'very_frequent' ? 'Very Frequent' : rating === 'frequent' ? 'Frequent' : 'Rare';
  }
  return rating === 'very_frequent' ? 'Sangat Sering' : rating === 'frequent' ? 'Sering' : 'Jarang';
}

export function LandingPage() {
  const { lang, setLang, theme, toggleThemeQuick } = useApp();

  const [toolsOpen, setToolsOpen] = useState(false);
  const [activeTab, setActiveTab] = useState<'keyword' | 'audit'>('keyword');

  // Keyword Explorer state
  const [kwInput, setKwInput] = useState('aplikasi kasir');
  const [locale, setLocale] = useState<'id' | 'en'>(lang);
  const [kwLoading, setKwLoading] = useState(false);
  const [kwResult, setKwResult] = useState<KeywordResearchResponse | null>(null);
  const [remaining, setRemaining] = useState<number>(MAX_DAILY_FREE);

  // Live Site Audit state
  const [auditUrl, setAuditUrl] = useState('https://example.com');
  const [auditLoading, setAuditLoading] = useState(false);
  const [auditResult, setAuditResult] = useState<LiveAuditPreview | null>(null);
  const [auditError, setAuditError] = useState<string | null>(null);

  const prefersDark =
    typeof window !== 'undefined' && window.matchMedia('(prefers-color-scheme: dark)').matches;
  const isDark = theme === 'dark' || (theme === 'system' && prefersDark);

  useEffect(() => {
    setLocale(lang);
  }, [lang]);

  // Hydrate daily search quota
  useEffect(() => {
    try {
      const today = new Date().toISOString().slice(0, 10);
      const raw = localStorage.getItem(FREE_LIMIT_KEY);
      if (raw) {
        const parsed = JSON.parse(raw) as { date: string; used: number };
        if (parsed.date === today) {
          setRemaining(Math.max(0, MAX_DAILY_FREE - parsed.used));
          return;
        }
      }
      localStorage.setItem(FREE_LIMIT_KEY, JSON.stringify({ date: today, used: 0 }));
      setRemaining(MAX_DAILY_FREE);
    } catch {}
  }, []);

  // Load initial preview result for "aplikasi kasir" without consuming quota
  useEffect(() => {
    fetch(`/api/keywords?q=${encodeURIComponent('aplikasi kasir')}&range=30d&lang=${lang}`)
      .then((r) => r.json())
      .then((json: KeywordResearchResponse) => setKwResult(json))
      .catch(() => {});
  }, [lang]);

  const consumeSearch = (): boolean => {
    const today = new Date().toISOString().slice(0, 10);
    try {
      const raw = localStorage.getItem(FREE_LIMIT_KEY);
      const parsed = raw ? (JSON.parse(raw) as { date: string; used: number }) : { date: today, used: 0 };
      const used = parsed.date === today ? parsed.used : 0;
      if (used >= MAX_DAILY_FREE) {
        setRemaining(0);
        return false;
      }
      const nextUsed = used + 1;
      localStorage.setItem(FREE_LIMIT_KEY, JSON.stringify({ date: today, used: nextUsed }));
      setRemaining(Math.max(0, MAX_DAILY_FREE - nextUsed));
      return true;
    } catch {
      return true;
    }
  };

  const handleKeywordSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!kwInput.trim()) return;
    if (!consumeSearch()) return;
    setKwLoading(true);
    try {
      const res = await fetch(
        `/api/keywords?q=${encodeURIComponent(kwInput.trim())}&range=30d&lang=${locale}`
      );
      const json = (await res.json()) as KeywordResearchResponse;
      setKwResult(json);
      fetch('/api/admin/track-tool', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          tool: 'keyword_explorer',
          target: kwInput.trim(),
          userEmail: 'guest',
          locale,
        }),
      }).catch(() => {});
    } finally {
      setKwLoading(false);
    }
  };

  const handleAuditSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!auditUrl.trim()) return;
    setAuditLoading(true);
    setAuditError(null);
    try {
      const res = await fetch('/api/audit-live', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ url: auditUrl.trim(), withPageSpeed: true, strategy: 'mobile' }),
      });
      const json = await res.json();
      if (!res.ok) {
        setAuditError(json.error || (lang === 'id' ? 'Gagal memindai URL.' : 'Failed to scan URL.'));
        setAuditResult(null);
      } else {
        setAuditResult(json as LiveAuditPreview);
        fetch('/api/admin/track-tool', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            tool: 'site_audit',
            target: auditUrl.trim(),
            userEmail: 'guest',
            locale: lang,
          }),
        }).catch(() => {});
      }
    } catch {
      setAuditError(lang === 'id' ? 'Tidak dapat terhubung ke server.' : 'Server connection error.');
    } finally {
      setAuditLoading(false);
    }
  };

  const mainKw = kwResult?.keywords?.[0];
  const organicCtr = mainKw ? Math.min(97, Math.max(46, 100 - Math.round(mainKw.kd * 0.45))) : 82;
  const kdValue = mainKw?.kd ?? 36;
  const kdLabel =
    kdValue >= 55
      ? lang === 'id'
        ? 'Tinggi'
        : 'Hard'
      : kdValue >= 35
      ? lang === 'id'
        ? 'Sedang'
        : 'Medium'
      : lang === 'id'
      ? 'Rendah'
      : 'Low';
  const kdColor = kdValue >= 55 ? '#ff3b30' : kdValue >= 35 ? '#ff9f0a' : '#34c759';

  return (
    <div className="min-h-screen flex flex-col">
      {/* Floating Apple-Style Glass Navbar */}
      <header className="sticky top-0 z-40 glass-panel border-b border-[var(--border-hairline)]">
        <div className="max-w-[1200px] mx-auto h-16 px-4 sm:px-6 flex items-center justify-between gap-4">
          <div className="flex items-center gap-6">
            <Link href="/" className="flex items-center gap-2.5">
              <div className="w-8 h-8 rounded-xl bg-gradient-to-br from-[#0071e3] to-[#409cff] flex items-center justify-center text-white shadow-sm">
                <Sparkles className="w-4 h-4" />
              </div>
              <span className="text-[15px] font-semibold tracking-tight">AMEX SEO</span>
            </Link>

            <nav className="hidden md:flex items-center gap-1 text-[13px] text-[var(--text-secondary)]">
              <div className="relative">
                <button
                  type="button"
                  onClick={() => setToolsOpen((v) => !v)}
                  onBlur={() => setTimeout(() => setToolsOpen(false), 180)}
                  className="px-3 py-1.5 rounded-full hover:text-[var(--text-primary)] hover:bg-[var(--surface-subtle)] inline-flex items-center gap-1 transition"
                >
                  {lang === 'id' ? 'Free SEO Tools' : 'Free SEO Tools'}
                  <ChevronDown className={`w-3.5 h-3.5 transition ${toolsOpen ? 'rotate-180' : ''}`} />
                </button>
                {toolsOpen && (
                  <div className="absolute left-0 mt-2 w-[480px] rounded-3xl bg-[var(--surface-elevated)] border border-[var(--border-hairline)] shadow-2xl p-4 grid grid-cols-2 gap-2">
                    <button
                      type="button"
                      onClick={() => {
                        setActiveTab('keyword');
                        setToolsOpen(false);
                        document.getElementById('free-tools')?.scrollIntoView({ behavior: 'smooth' });
                      }}
                      className="p-3 rounded-2xl hover:bg-[var(--surface-subtle)] text-left transition"
                    >
                      <div className="text-sm font-semibold text-[var(--text-primary)] flex items-center gap-2">
                        <Search className="w-4 h-4 text-[#0071e3]" />
                        Keyword Explorer
                      </div>
                      <p className="text-[11px] text-[var(--text-secondary)] mt-1">
                        {lang === 'id'
                          ? 'Volume, rating, CTR & pertanyaan Google.'
                          : 'Volume, ratings, CTR & Google questions.'}
                      </p>
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setActiveTab('audit');
                        setToolsOpen(false);
                        document.getElementById('free-tools')?.scrollIntoView({ behavior: 'smooth' });
                      }}
                      className="p-3 rounded-2xl hover:bg-[var(--surface-subtle)] text-left transition"
                    >
                      <div className="text-sm font-semibold text-[var(--text-primary)] flex items-center gap-2">
                        <ShieldCheck className="w-4 h-4 text-emerald-500" />
                        Live Site Audit
                      </div>
                      <p className="text-[11px] text-[var(--text-secondary)] mt-1">
                        {lang === 'id'
                          ? 'Scan URL asli + Google PageSpeed Insights.'
                          : 'Live URL crawl + Google PageSpeed Insights.'}
                      </p>
                    </button>
                    <Link
                      href="/login"
                      className="p-3 rounded-2xl hover:bg-[var(--surface-subtle)] text-left transition"
                    >
                      <div className="text-sm font-semibold text-[var(--text-primary)] flex items-center gap-2">
                        <BarChart3 className="w-4 h-4 text-violet-500" />
                        Web Analytics
                      </div>
                      <p className="text-[11px] text-[var(--text-secondary)] mt-1">
                        {lang === 'id' ? 'Cookie-free + deteksi trafik AI.' : 'Cookie-free + AI referral tracking.'}
                      </p>
                    </Link>
                    <Link
                      href="/login"
                      className="p-3 rounded-2xl hover:bg-[var(--surface-subtle)] text-left transition"
                    >
                      <div className="text-sm font-semibold text-[var(--text-primary)] flex items-center gap-2">
                        <TrendingUp className="w-4 h-4 text-amber-500" />
                        Rank Tracker
                      </div>
                      <p className="text-[11px] text-[var(--text-secondary)] mt-1">
                        {lang === 'id' ? 'Desktop, Mobile & Share of Voice.' : 'Desktop, Mobile & Share of Voice.'}
                      </p>
                    </Link>
                  </div>
                )}
              </div>
              <a
                href="#features"
                className="px-3 py-1.5 rounded-full hover:text-[var(--text-primary)] hover:bg-[var(--surface-subtle)] transition"
              >
                {lang === 'id' ? 'Fitur' : 'Features'}
              </a>
              <Link
                href="/login"
                className="px-3 py-1.5 rounded-full hover:text-[var(--text-primary)] hover:bg-[var(--surface-subtle)] transition"
              >
                API
              </Link>
            </nav>
          </div>

          <div className="flex items-center gap-2">
            <div className="hidden sm:flex items-center p-1 rounded-full bg-[var(--surface-subtle)] border border-[var(--border-hairline)]">
              <Globe className="w-3.5 h-3.5 text-[var(--text-tertiary)] ml-2 mr-1" />
              {(['id', 'en'] as const).map((code) => (
                <button
                  key={code}
                  type="button"
                  onClick={() => setLang(code)}
                  className={`px-2 py-0.5 rounded-full text-[11px] font-medium uppercase transition ${
                    lang === code
                      ? 'bg-[var(--surface-elevated)] text-[var(--text-primary)] shadow-sm'
                      : 'text-[var(--text-secondary)]'
                  }`}
                >
                  {code}
                </button>
              ))}
            </div>
            <button
              type="button"
              onClick={toggleThemeQuick}
              aria-label="Toggle theme"
              className="p-2 rounded-full bg-[var(--surface-subtle)] border border-[var(--border-hairline)] text-[var(--text-primary)] hover:bg-[var(--surface-hover)] transition"
            >
              {isDark ? <Sun className="w-3.5 h-3.5" /> : <Moon className="w-3.5 h-3.5" />}
            </button>
            <Link
              href="/login"
              className="hidden sm:inline-flex px-3.5 py-1.5 rounded-full text-[13px] font-medium text-[var(--text-secondary)] hover:text-[var(--text-primary)] transition"
            >
              {lang === 'id' ? 'Masuk' : 'Log in'}
            </Link>
            <Link
              href="/login"
              className="px-4 py-1.5 rounded-full text-[13px] font-medium bg-[#0071e3] hover:bg-[#0077ed] text-white shadow-sm transition whitespace-nowrap"
            >
              {lang === 'id' ? 'Mulai Gratis' : 'Start Free'}
            </Link>
          </div>
        </div>
      </header>

      {/* Hero Section */}
      <section className="max-w-[1120px] mx-auto px-4 sm:px-6 pt-14 sm:pt-20 pb-10 text-center w-full">
        <div className="inline-flex items-center gap-2 px-3.5 py-1 rounded-full bg-[var(--accent-soft)] text-[var(--accent-text)] text-xs font-medium mb-6">
          <Sparkles className="w-3.5 h-3.5" />
          {lang === 'id'
            ? 'Intelligence Suite • Gratis Coba Tanpa Daftar'
            : 'Intelligence Suite • Try Free, No Card Required'}
        </div>
        <h1 className="text-4xl sm:text-6xl font-semibold tracking-[-0.035em] leading-[1.08] max-w-[820px] mx-auto">
          {lang === 'id' ? (
            <>
              Riset SEO & Audit Website,{' '}
              <span className="bg-gradient-to-r from-[#0071e3] via-[#5e5ce6] to-[#af52de] bg-clip-text text-transparent">
                setajam Apple.
              </span>
            </>
          ) : (
            <>
              SEO Research & Site Audits,{' '}
              <span className="bg-gradient-to-r from-[#0071e3] via-[#5e5ce6] to-[#af52de] bg-clip-text text-transparent">
                effortlessly clear.
              </span>
            </>
          )}
        </h1>
        <p className="text-base sm:text-lg text-[var(--text-secondary)] max-w-[620px] mx-auto mt-5 leading-relaxed">
          {lang === 'id'
            ? 'Temukan kata kunci Google, pertanyaan pengguna, skor PageSpeed asli, dan visibilitas AI Search — langsung dari satu workspace bento.'
            : 'Discover Google keywords, user questions, real PageSpeed scores, and AI search visibility — all inside one bento workspace.'}
        </p>
      </section>

      {/* Interactive Dual Free SEO Tool Card (Moz-Inspired, Apple-Refined) */}
      <section id="free-tools" className="max-w-[1040px] mx-auto px-4 sm:px-6 w-full">
        <div className="bento-card p-6 sm:p-9 shadow-xl">
          {/* Segmented Mode Switch */}
          <div className="flex flex-col items-center gap-3 mb-6">
            <div className="inline-flex p-1 rounded-full bg-[var(--surface-subtle)] border border-[var(--border-hairline)]">
              <button
                type="button"
                onClick={() => setActiveTab('keyword')}
                className={`px-4 py-2 rounded-full text-xs sm:text-sm font-medium inline-flex items-center gap-2 transition ${
                  activeTab === 'keyword'
                    ? 'bg-[var(--surface-elevated)] text-[var(--text-primary)] shadow-sm'
                    : 'text-[var(--text-secondary)]'
                }`}
              >
                <Search className="w-3.5 h-3.5" />
                Keyword Explorer
              </button>
              <button
                type="button"
                onClick={() => setActiveTab('audit')}
                className={`px-4 py-2 rounded-full text-xs sm:text-sm font-medium inline-flex items-center gap-2 transition ${
                  activeTab === 'audit'
                    ? 'bg-[var(--surface-elevated)] text-[var(--text-primary)] shadow-sm'
                    : 'text-[var(--text-secondary)]'
                }`}
              >
                <ShieldCheck className="w-3.5 h-3.5" />
                Live Site Audit
                <span className="px-1.5 py-0.5 rounded-full text-[9px] font-semibold bg-emerald-500/15 text-emerald-600 dark:text-emerald-400">
                  LIVE
                </span>
              </button>
            </div>
            <h2 className="text-xl sm:text-2xl font-semibold tracking-tight text-center mt-1">
              {activeTab === 'keyword'
                ? lang === 'id'
                  ? 'Pratinjau Kekuatan Keyword Explorer'
                  : 'Preview the power of Keyword Explorer'
                : lang === 'id'
                ? 'Audit SEO & Kecepatan Website Secara Langsung'
                : 'Audit Any Website Speed & SEO Live'}
            </h2>
            <p className="text-xs sm:text-sm text-[var(--text-secondary)] text-center">
              {activeTab === 'keyword'
                ? lang === 'id'
                  ? 'Masukkan kata kunci untuk melihat volume bulanan, organic CTR, difficulty, & saran terbaik.'
                  : 'Enter a keyword and see top suggestions, monthly volume, organic CTR, and difficulty.'
                : lang === 'id'
                ? 'Didukung Live Crawler & Google PageSpeed Insights asli (LCP, CLS, INP, dan solusi perbaikan).'
                : 'Powered by our live crawler & real Google PageSpeed Insights (LCP, CLS, INP & fixes).'}
            </p>
          </div>

          {activeTab === 'keyword' ? (
            <form onSubmit={handleKeywordSubmit} className="flex flex-col items-center gap-4">
              <div className="w-full grid grid-cols-1 md:grid-cols-12 gap-3">
                <div className="md:col-span-8">
                  <label className="block text-[11px] font-medium text-[var(--text-secondary)] mb-1.5">
                    {lang === 'id' ? 'Masukkan kata kunci *' : 'Enter a keyword *'}
                  </label>
                  <input
                    type="text"
                    required
                    value={kwInput}
                    onChange={(e) => setKwInput(e.target.value)}
                    placeholder="aplikasi kasir"
                    className="w-full px-4 py-3 rounded-2xl bg-[var(--surface-subtle)] border border-[var(--border-hairline)] text-sm focus:outline-none focus:ring-2 focus:ring-[#0071e3]"
                  />
                </div>
                <div className="md:col-span-4">
                  <label className="block text-[11px] font-medium text-[var(--text-secondary)] mb-1.5">
                    {lang === 'id' ? 'Pilih lokasi' : 'Select locale'}
                  </label>
                  <select
                    value={locale}
                    onChange={(e) => setLocale(e.target.value as 'id' | 'en')}
                    className="w-full px-4 py-3 rounded-2xl bg-[var(--surface-subtle)] border border-[var(--border-hairline)] text-sm focus:outline-none focus:ring-2 focus:ring-[#0071e3]"
                  >
                    <option value="id">Indonesia - id-ID</option>
                    <option value="en">United States - en-US</option>
                  </select>
                </div>
              </div>

              {remaining === 0 ? (
                <div className="flex flex-col items-center gap-2 mt-1">
                  <p className="text-xs text-rose-500 font-medium">
                    {lang === 'id'
                      ? 'Kuota 3 pencarian gratis hari ini sudah habis.'
                      : 'You have reached the 3 free searches/day limit.'}
                  </p>
                  <Link
                    href="/login"
                    className="px-6 py-3 rounded-full bg-[#0071e3] hover:bg-[#0077ed] text-white text-sm font-medium inline-flex items-center gap-2 shadow-md transition"
                  >
                    {lang === 'id' ? 'Daftar Gratis untuk Unlimited' : 'Sign Up Free for Unlimited'}
                    <ArrowRight className="w-4 h-4" />
                  </Link>
                </div>
              ) : (
                <div className="flex flex-col items-center gap-2 mt-1">
                  <button
                    type="submit"
                    disabled={kwLoading}
                    className="px-7 py-3 rounded-full bg-[#0071e3] hover:bg-[#0077ed] text-white text-sm font-medium inline-flex items-center gap-2 shadow-md transition disabled:opacity-60"
                  >
                    {kwLoading ? <RefreshCw className="w-4 h-4 animate-spin" /> : <Search className="w-4 h-4" />}
                    {lang === 'id' ? 'Cari Keywords' : 'Find Keywords'}
                  </button>
                  <span className="text-[11px] text-[var(--text-tertiary)]">
                    *{lang === 'id'
                      ? `Batas ${MAX_DAILY_FREE} pencarian/hari • Sisa ${remaining} hari ini`
                      : `Limit ${MAX_DAILY_FREE} searches/day • ${remaining} left today`}
                  </span>
                </div>
              )}
            </form>
          ) : (
            <form onSubmit={handleAuditSubmit} className="flex flex-col items-center gap-4">
              <div className="w-full flex flex-col sm:flex-row gap-3">
                <div className="relative flex-1">
                  <Globe className="w-4 h-4 text-[var(--text-tertiary)] absolute left-4 top-1/2 -translate-y-1/2" />
                  <input
                    type="text"
                    required
                    value={auditUrl}
                    onChange={(e) => setAuditUrl(e.target.value)}
                    placeholder="https://domainkamu.com"
                    className="w-full pl-11 pr-4 py-3 rounded-2xl bg-[var(--surface-subtle)] border border-[var(--border-hairline)] text-sm focus:outline-none focus:ring-2 focus:ring-[#0071e3]"
                  />
                </div>
                <button
                  type="submit"
                  disabled={auditLoading}
                  className="px-7 py-3 rounded-full bg-[#0071e3] hover:bg-[#0077ed] text-white text-sm font-medium inline-flex items-center justify-center gap-2 shadow-md transition disabled:opacity-60 whitespace-nowrap"
                >
                  {auditLoading ? (
                    <RefreshCw className="w-4 h-4 animate-spin" />
                  ) : (
                    <Activity className="w-4 h-4" />
                  )}
                  {auditLoading
                    ? lang === 'id'
                      ? 'Memindai...'
                      : 'Scanning...'
                    : lang === 'id'
                    ? 'Scan Website Asli'
                    : 'Scan Live URL'}
                </button>
              </div>
              {auditError && (
                <p className="text-xs text-rose-500 font-medium">{auditError}</p>
              )}
            </form>
          )}
        </div>
      </section>

      {/* Results Section — Freemium Teaser */}
      <section className="max-w-[1040px] mx-auto px-4 sm:px-6 pt-12 pb-16 w-full">
        {activeTab === 'keyword' && kwResult ? (
          <div className="flex flex-col gap-6">
            <div className="text-center">
              <div className="text-xs uppercase tracking-wider text-[var(--text-tertiary)] font-medium">
                {lang === 'id' ? 'Menampilkan hasil untuk' : 'Showing results for'}
              </div>
              <div className="text-2xl sm:text-3xl font-semibold tracking-tight text-[var(--accent-text)] mt-1">
                {kwResult.query}
              </div>
            </div>

            {/* 3 KPI Ring Cards (Volume, Organic CTR, Difficulty) */}
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              <div className="bento-card p-6 flex flex-col justify-between gap-3">
                <div className="flex items-center justify-between">
                  <span className="text-sm font-medium text-[var(--text-secondary)]">Volume</span>
                  {mainKw && (
                    <span className="px-2.5 py-0.5 rounded-full text-[11px] font-medium bg-emerald-500/12 text-emerald-600 dark:text-emerald-400">
                      {getRatingLabel(mainKw.rating, lang)}
                    </span>
                  )}
                </div>
                <div className="text-4xl font-semibold tracking-tight tabular-nums">
                  {mainKw ? formatNumber(mainKw.volume) : '—'}
                </div>
                <p className="text-xs text-[var(--text-tertiary)]">
                  {lang === 'id'
                    ? 'Estimasi jumlah pencarian per bulan untuk kata kunci ini.'
                    : 'Estimated monthly search queries for this keyword.'}
                </p>
              </div>

              <div className="bento-card p-6 flex flex-col justify-between gap-3">
                <span className="text-sm font-medium text-[var(--text-secondary)]">Organic CTR</span>
                <div className="flex items-center gap-3.5">
                  <RingGauge value={organicCtr} color="#0071e3" />
                  <span className="text-4xl font-semibold tracking-tight tabular-nums">
                    {organicCtr}%
                  </span>
                </div>
                <p className="text-xs text-[var(--text-tertiary)]">
                  {lang === 'id'
                    ? 'Persentase klik yang tersedia untuk hasil organik Google.'
                    : 'Percentage of clicks available to traditional organic results.'}
                </p>
              </div>

              <div className="bento-card p-6 flex flex-col justify-between gap-3">
                <span className="text-sm font-medium text-[var(--text-secondary)]">Difficulty (KD)</span>
                <div className="flex items-center gap-3.5">
                  <RingGauge value={kdValue} color={kdColor} />
                  <span className="text-4xl font-semibold tracking-tight tabular-nums">
                    {kdValue}
                  </span>
                  <span className="px-2.5 py-0.5 rounded-full text-[11px] font-semibold bg-[var(--surface-subtle)]">
                    {kdLabel}
                  </span>
                </div>
                <p className="text-xs text-[var(--text-tertiary)]">
                  {lang === 'id'
                    ? 'Estimasi tingkat kesulitan untuk masuk peringkat 10 besar Google.'
                    : 'Score showing how hard it is to rank in the top 10 spots.'}
                </p>
              </div>
            </div>

            {/* Split Suggestions: Free Top 5 vs Blurred Locked Questions */}
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 mt-2">
              <div className="lg:col-span-6 bento-card p-6 flex flex-col">
                <h3 className="text-base font-semibold tracking-tight mb-4">
                  Top Keyword Suggestions
                </h3>
                <div className="divide-y divide-[var(--border-hairline)]">
                  <div className="pb-2 flex items-center justify-between text-[11px] uppercase tracking-wider text-[var(--text-tertiary)] font-medium">
                    <span>Keyword</span>
                    <span>Monthly Volume</span>
                  </div>
                  {kwResult.keywords.slice(0, 5).map((kw) => (
                    <div key={kw.id} className="py-3 flex items-center justify-between gap-3 text-sm">
                      <div className="min-w-0">
                        <div className="font-medium truncate">{kw.keyword}</div>
                        <span className="text-[10px] text-[var(--text-tertiary)]">
                          {getRatingLabel(kw.rating, lang)}
                        </span>
                      </div>
                      <span className="font-semibold tabular-nums shrink-0">
                        {kw.volume.toLocaleString('en-US')}
                      </span>
                    </div>
                  ))}
                </div>
              </div>

              {/* Blurred Locked Card */}
              <div className="lg:col-span-6 bento-card p-6 relative overflow-hidden min-h-[300px] flex items-center justify-center">
                <div className="absolute inset-0 p-6 blur-[6px] opacity-55 select-none pointer-events-none flex flex-col gap-3">
                  <div className="text-base font-semibold">Related Questions & Clusters</div>
                  {kwResult.questions.slice(0, 5).map((q) => (
                    <div
                      key={q.id}
                      className="flex items-center justify-between py-2.5 border-b border-[var(--border-hairline)] text-sm"
                    >
                      <span>{q.question}</span>
                      <span className="tabular-nums font-semibold">{q.volume}</span>
                    </div>
                  ))}
                </div>

                <div className="relative z-10 text-center max-w-[320px] p-6 rounded-3xl bg-[var(--surface-elevated)]/92 backdrop-blur-xl border border-[var(--border-hairline)] shadow-xl flex flex-col items-center gap-3">
                  <div className="w-11 h-11 rounded-2xl bg-[var(--accent-soft)] text-[var(--accent-text)] flex items-center justify-center">
                    <Lock className="w-5 h-5" />
                  </div>
                  <h4 className="text-base font-semibold tracking-tight leading-snug">
                    {lang === 'id'
                      ? 'Lihat pertanyaan terkait, cluster & Export CSV'
                      : 'Unlock related questions, clusters & CSV export'}
                  </h4>
                  <p className="text-xs text-[var(--text-secondary)]">
                    {lang === 'id'
                      ? 'Buat akun AMEX SEO gratis untuk membuka seluruh data riset & fitur Rank Tracker.'
                      : 'Create a free AMEX SEO account to unlock full keyword research & Rank Tracker.'}
                  </p>
                  <Link
                    href="/login"
                    className="mt-1 px-5 py-2.5 rounded-full bg-[#0071e3] hover:bg-[#0077ed] text-white text-xs font-medium inline-flex items-center gap-1.5 shadow-sm transition"
                  >
                    {lang === 'id' ? 'Daftar Gratis Sekarang' : 'Sign Up Free Now'}
                    <ArrowRight className="w-3.5 h-3.5" />
                  </Link>
                </div>
              </div>
            </div>
          </div>
        ) : activeTab === 'audit' && auditResult ? (
          <div className="flex flex-col gap-5">
            <div className="text-center">
              <div className="text-xs uppercase tracking-wider text-[var(--text-tertiary)] font-medium">
                {lang === 'id' ? 'Hasil scan langsung untuk' : 'Live audit results for'}
              </div>
              <div className="text-xl font-semibold text-[var(--accent-text)] mt-1 break-all">
                {auditResult.url}
              </div>
            </div>

            <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
              <div className="bento-card p-5 flex items-center gap-3.5">
                <RingGauge value={auditResult.healthScore} color="#34c759" />
                <div>
                  <div className="text-xs text-[var(--text-secondary)]">Health Score</div>
                  <div className="text-2xl font-semibold tabular-nums">{auditResult.healthScore}%</div>
                </div>
              </div>
              <div className="bento-card p-5 flex items-center gap-3.5">
                <RingGauge value={auditResult.pageSpeed?.performanceScore ?? 0} color="#0071e3" />
                <div>
                  <div className="text-xs text-[var(--text-secondary)]">PageSpeed</div>
                  <div className="text-2xl font-semibold tabular-nums">
                    {auditResult.pageSpeed?.performanceScore ?? '—'}
                  </div>
                </div>
              </div>
              <div className="bento-card p-5">
                <div className="text-xs text-[var(--text-secondary)]">LCP / CLS</div>
                <div className="text-2xl font-semibold tabular-nums mt-1">
                  {auditResult.pageSpeed?.lcpMs != null
                    ? `${(auditResult.pageSpeed.lcpMs / 1000).toFixed(2)}s`
                    : '—'}{' '}
                  <span className="text-sm font-normal text-[var(--text-tertiary)]">
                    / {auditResult.pageSpeed?.cls ?? '—'}
                  </span>
                </div>
              </div>
              <div className="bento-card p-5">
                <div className="text-xs text-[var(--text-secondary)]">TTFB / Status</div>
                <div className="text-2xl font-semibold tabular-nums mt-1">
                  {auditResult.ttfbMs}ms{' '}
                  <span className="text-sm font-normal text-emerald-600 dark:text-emerald-400">
                    ({auditResult.status})
                  </span>
                </div>
              </div>
            </div>

            <div className="bento-card p-6 flex flex-col gap-3">
              <div className="flex items-center justify-between">
                <h3 className="text-base font-semibold">
                  {lang === 'id'
                    ? `Ditemukan ${auditResult.issues.length} temuan SEO`
                    : `Found ${auditResult.issues.length} SEO issues`}
                </h3>
                <Link
                  href="/login"
                  className="text-xs font-medium text-[var(--accent-text)] inline-flex items-center gap-1 hover:underline"
                >
                  {lang === 'id' ? 'Simpan & Pantau di Dashboard' : 'Track in Dashboard'}
                  <ArrowRight className="w-3.5 h-3.5" />
                </Link>
              </div>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                {auditResult.issues.slice(0, 4).map((iss) => (
                  <div
                    key={iss.id}
                    className="p-3.5 rounded-2xl bg-[var(--surface-subtle)] border border-[var(--border-hairline)]"
                  >
                    <div className="text-sm font-semibold">
                      {lang === 'id' ? iss.titleId : iss.titleEn}
                    </div>
                    <p className="text-xs text-[var(--text-secondary)] mt-1">
                      {lang === 'id' ? iss.solutionId : iss.solutionEn}
                    </p>
                  </div>
                ))}
              </div>
            </div>
          </div>
        ) : null}
      </section>

      {/* Bento Features Showcase */}
      <section id="features" className="max-w-[1120px] mx-auto px-4 sm:px-6 py-12 w-full">
        <div className="text-center max-w-[600px] mx-auto mb-10">
          <h2 className="text-3xl font-semibold tracking-tight">
            {lang === 'id'
              ? 'Lebih dari sekadar cek keyword.'
              : 'More than a keyword checker.'}
          </h2>
          <p className="text-sm text-[var(--text-secondary)] mt-2">
            {lang === 'id'
              ? 'Masuk ke dashboard bento untuk mengelola seluruh pertumbuhan SEO website kamu.'
              : 'Step inside the bento dashboard to orchestrate your entire SEO growth.'}
          </p>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          <div className="bento-card p-6 flex flex-col gap-3">
            <div className="w-10 h-10 rounded-2xl bg-[#0071e3]/12 text-[#0071e3] flex items-center justify-center">
              <LayoutGrid className="w-5 h-5" />
            </div>
            <h3 className="text-base font-semibold">Bento Drag & Drop</h3>
            <p className="text-xs text-[var(--text-secondary)] leading-relaxed">
              {lang === 'id'
                ? 'Atur ukuran, posisi, dan visibilitas setiap widget dashboard sesuai kebutuhanmu.'
                : 'Resize, reorder, and customize every dashboard card to match your workflow.'}
            </p>
          </div>
          <div className="bento-card p-6 flex flex-col gap-3">
            <div className="w-10 h-10 rounded-2xl bg-violet-500/12 text-violet-500 flex items-center justify-center">
              <Bot className="w-5 h-5" />
            </div>
            <h3 className="text-base font-semibold">AI Search Visibility</h3>
            <p className="text-xs text-[var(--text-secondary)] leading-relaxed">
              {lang === 'id'
                ? 'Lacak trafik referral dari ChatGPT, Perplexity, Gemini, dan Google AI Overviews.'
                : 'Track referrals from ChatGPT, Perplexity, Gemini, and Google AI Overviews.'}
            </p>
          </div>
          <div className="bento-card p-6 flex flex-col gap-3">
            <div className="w-10 h-10 rounded-2xl bg-emerald-500/12 text-emerald-500 flex items-center justify-center">
              <TrendingUp className="w-5 h-5" />
            </div>
            <h3 className="text-base font-semibold">Rank Tracker</h3>
            <p className="text-xs text-[var(--text-secondary)] leading-relaxed">
              {lang === 'id'
                ? 'Pantau posisi Desktop & Mobile, Share of Voice, dan deteksi kanibalisasi.'
                : 'Monitor Desktop & Mobile positions, Share of Voice, and cannibalization.'}
            </p>
          </div>
          <div className="bento-card p-6 flex flex-col gap-3">
            <div className="w-10 h-10 rounded-2xl bg-amber-500/12 text-amber-500 flex items-center justify-center">
              <KeyRound className="w-5 h-5" />
            </div>
            <h3 className="text-base font-semibold">Public API & D1</h3>
            <p className="text-xs text-[var(--text-secondary)] leading-relaxed">
              {lang === 'id'
                ? 'API Key ter-hash SHA-256 di Cloudflare D1 siap untuk integrasi tim & agensi.'
                : 'SHA-256 hashed API keys backed by Cloudflare D1 for agencies and devs.'}
            </p>
          </div>
        </div>
      </section>

      {/* Footer */}
      <footer className="mt-auto border-t border-[var(--border-hairline)] glass-panel">
        <div className="max-w-[1200px] mx-auto px-4 sm:px-6 py-8 flex flex-wrap items-center justify-between gap-4 text-xs text-[var(--text-tertiary)]">
          <div className="flex items-center gap-2 font-medium text-[var(--text-primary)]">
            <Sparkles className="w-3.5 h-3.5 text-[#0071e3]" />
            AMEX SEO © 2026
          </div>
          <div className="flex items-center gap-5">
            <Link href="/login" className="hover:text-[var(--text-primary)] transition">
              {lang === 'id' ? 'Masuk' : 'Log in'}
            </Link>
            <a href="#free-tools" className="hover:text-[var(--text-primary)] transition">
              Free Tools
            </a>
            <a href="#features" className="hover:text-[var(--text-primary)] transition">
              {lang === 'id' ? 'Fitur' : 'Features'}
            </a>
          </div>
        </div>
      </footer>
    </div>
  );
}
