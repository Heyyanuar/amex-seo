'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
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
  Bot,
  Activity,
  RefreshCw,
  CheckCircle2,
  Zap,
  Terminal,
  Copy,
  Check,
  Code2,
  KeyRound,
  CreditCard,
} from 'lucide-react';
import { useApp } from './AppProvider';
import { formatNumber } from '@/lib/export';
import { COUNTRY_LOCALES } from '@/lib/countries';
import { PLANS, type PlanId } from '@/lib/plans';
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

function RingGauge({ value, color, size = 44 }: { value: number; color: string; size?: number }) {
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
  const router = useRouter();
  const { user, lang, setLang, theme, toggleThemeQuick } = useApp();
  const [busyPlan, setBusyPlan] = useState<PlanId | null>(null);
  const [apiCopied, setApiCopied] = useState(false);

  const sampleCurl = `curl -X POST https://amexseo.my.id/api/v1/geo-check \\
  -H "Content-Type: application/json" \\
  -H "x-api-key: amx_your_api_key" \\
  -d '{"domain":"domainkamu.com"}'`;

  const copyCurl = async () => {
    try {
      await navigator.clipboard.writeText(sampleCurl);
      setApiCopied(true);
      setTimeout(() => setApiCopied(false), 1800);
    } catch {}
  };

  const handleSelectPlan = async (planId: PlanId) => {
    if (planId === 'free') {
      (window as unknown as { amexSeo?: { track?: (e: string) => void } }).amexSeo?.track?.('klik_daftar');
      router.push(user ? '/' : '/login');
      return;
    }
    if (!user?.email) {
      (window as unknown as { amexSeo?: { track?: (e: string) => void } }).amexSeo?.track?.('klik_daftar');
      router.push(`/login?next=${encodeURIComponent(`/billing?plan=${planId}`)}`);
      return;
    }
    setBusyPlan(planId);
    try {
      const res = await fetch('/api/billing/create-transaction', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          plan: planId,
          userEmail: user.email,
          userName: user.displayName,
          userUid: user.uid,
        }),
      });
      const json = await res.json();
      if (res.ok && json.redirectUrl) {
        window.open(json.redirectUrl, '_blank', 'noopener,noreferrer');
      }
      router.push('/billing');
    } catch {
      router.push('/billing');
    } finally {
      setBusyPlan(null);
    }
  };

  const [toolsOpen, setToolsOpen] = useState(false);
  const [activeTab, setActiveTab] = useState<'keyword' | 'audit'>('keyword');

  // Empty keyword input by default (no auto-search)
  const [kwInput, setKwInput] = useState('');
  const [countryCode, setCountryCode] = useState('ID');
  const [kwLoading, setKwLoading] = useState(false);
  const [kwResult, setKwResult] = useState<KeywordResearchResponse | null>(null);
  const [remaining, setRemaining] = useState<number>(MAX_DAILY_FREE);

  // Live Site Audit state (empty input by default)
  const [auditUrl, setAuditUrl] = useState('');
  const [auditLoading, setAuditLoading] = useState(false);
  const [auditResult, setAuditResult] = useState<LiveAuditPreview | null>(null);
  const [auditError, setAuditError] = useState<string | null>(null);

  const isDark = theme === 'dark';

  const selectedCountry = COUNTRY_LOCALES.find((c) => c.code === countryCode) || COUNTRY_LOCALES[0];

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
        `/api/keywords?q=${encodeURIComponent(kwInput.trim())}&range=30d&lang=${selectedCountry.lang}`
      );
      const json = (await res.json()) as KeywordResearchResponse;
      setKwResult(json);
      fetch('/api/admin/track-tool', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          tool: 'keyword_explorer',
          target: `${kwInput.trim()} (${countryCode})`,
          userEmail: 'guest',
          locale: countryCode,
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

  const asiaCountries = COUNTRY_LOCALES.filter((c) => c.region === 'asia');
  const globalCountries = COUNTRY_LOCALES.filter((c) => c.region === 'global');

  const faqs =
    lang === 'id'
      ? [
          {
            q: 'Apa itu AMEX SEO dan mengapa cocok untuk Indonesia & Asia?',
            a: 'AMEX SEO adalah platform SEO dan GEO (Generative Engine Optimization) modern yang dioptimalkan untuk bisnis, kreator, dan agensi di Indonesia serta Asia. Infrastruktur kami berjalan di Cloudflare edge APAC dengan latensi rendah, pilihan lokasi riset negara Asia hingga global, serta dukungan antarmuka Indonesia & Inggris.',
          },
          {
            q: 'Apakah AMEX SEO bisa mendeteksi trafik dari ChatGPT, Perplexity, dan AI Overviews?',
            a: 'Ya. Web Analytics cookie-free kami secara otomatis mengenali referral dari ChatGPT, Perplexity, Gemini, Claude, dan Copilot, sementara Rank Tracker memantau kemunculan Google AI Overviews.',
          },
          {
            q: 'Apakah Live Site Audit di AMEX SEO menggunakan data asli?',
            a: 'Ya. Setiap pemindaian Live Site Audit langsung membaca HTML halaman asli Anda dan mengambil skor Performance, SEO, LCP, CLS, serta INP langsung dari Google PageSpeed Insights API.',
          },
          {
            q: 'Apakah saya bisa mencoba AMEX SEO secara gratis?',
            a: 'Tentu. Pengunjung dapat langsung mencoba Keyword Explorer dan Live Site Audit di halaman ini secara gratis, lalu membuat akun gratis untuk membuka seluruh data pertanyaan, clustering, dan dashboard bento.',
          },
        ]
      : [
          {
            q: 'What is AMEX SEO and why is it built for Indonesia & Asia?',
            a: 'AMEX SEO is a modern SEO and GEO (Generative Engine Optimization) platform built for businesses, creators, and agencies across Indonesia and Asia. Powered by Cloudflare APAC edge infrastructure, it delivers ultra-low latency, Asia-first locale targeting, and bilingual ID/EN workflows.',
          },
          {
            q: 'Does AMEX SEO track traffic from ChatGPT, Perplexity, and AI Overviews?',
            a: 'Yes. Our cookie-free Web Analytics automatically detects AI referrals from ChatGPT, Perplexity, Gemini, Claude, and Copilot, while Rank Tracker monitors Google AI Overviews.',
          },
          {
            q: 'Does Live Site Audit use real Google data?',
            a: 'Yes. Every live scan crawls your real page HTML and pulls live Performance, SEO, LCP, CLS, and INP metrics directly from the Google PageSpeed Insights API.',
          },
          {
            q: 'Can I try AMEX SEO for free?',
            a: 'Yes. Try Keyword Explorer and Live Site Audit right on this page for free, then create a free account to unlock full questions, keyword clusters, and the drag-and-drop bento dashboard.',
          },
        ];

  return (
    <div className="min-h-screen flex flex-col">
      {/* Slim Apple-Style Navbar (No API / No Masuk links) */}
      <header className="sticky top-0 z-40 glass-panel border-b border-[var(--border-hairline)]">
        <div className="max-w-[1200px] mx-auto h-16 px-4 sm:px-6 flex items-center justify-between gap-4">
          <div className="flex items-center gap-6">
            <Link href="/" className="flex items-center gap-2.5">
              <img
                src="/logo.jpg"
                alt="AMEX SEO"
                className="w-8 h-8 rounded-xl object-cover shadow-sm"
              />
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
                  Free SEO Tools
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
              <a
                href="#pricing"
                className="px-3 py-1.5 rounded-full hover:text-[var(--text-primary)] hover:bg-[var(--surface-subtle)] transition"
              >
                {lang === 'id' ? 'Harga' : 'Pricing'}
              </a>
              <Link
                href="/blog"
                className="px-3 py-1.5 rounded-full hover:text-[var(--text-primary)] hover:bg-[var(--surface-subtle)] transition"
              >
                Blog
              </Link>
              <Link
                href="/learn"
                className="px-3 py-1.5 rounded-full hover:text-[var(--text-primary)] hover:bg-[var(--surface-subtle)] transition"
              >
                Learn
              </Link>
              <a
                href="#faq"
                className="px-3 py-1.5 rounded-full hover:text-[var(--text-primary)] hover:bg-[var(--surface-subtle)] transition"
              >
                FAQ
              </a>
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
              onClick={() => {
                (window as unknown as { amexSeo?: { track?: (e: string) => void } }).amexSeo?.track?.('klik_daftar');
              }}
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
            ? 'Platform SEO & GEO Terbaik untuk Indonesia & Asia'
            : 'The Modern SEO & GEO Platform for Indonesia & Asia'}
        </div>
        <h1 className="text-4xl sm:text-6xl font-semibold tracking-[-0.035em] leading-[1.08] max-w-[880px] mx-auto">
          {lang === 'id' ? (
            <>
              Dominasi Google & AI Search,{' '}
              <span className="bg-gradient-to-r from-[#0071e3] via-[#5e5ce6] to-[#af52de] bg-clip-text text-transparent">
                lebih cepat & jernih.
              </span>
            </>
          ) : (
            <>
              Win Google & AI Search,{' '}
              <span className="bg-gradient-to-r from-[#0071e3] via-[#5e5ce6] to-[#af52de] bg-clip-text text-transparent">
                faster and clearer.
              </span>
            </>
          )}
        </h1>
        <p className="text-base sm:text-lg text-[var(--text-secondary)] max-w-[660px] mx-auto mt-5 leading-relaxed">
          {lang === 'id'
            ? 'Riset keyword lintas negara Asia, audit SEO & PageSpeed real-time, analytics cookie-free, dan pantau visibilitas di ChatGPT, Perplexity, Gemini, serta AI Overviews.'
            : 'Research keywords across Asia and global markets, run live PageSpeed site audits, track cookie-free traffic, and monitor citations in ChatGPT, Perplexity, Gemini, and AI Overviews.'}
        </p>
      </section>

      {/* Interactive Dual Free SEO Tool Card */}
      <section id="free-tools" className="max-w-[1040px] mx-auto px-4 sm:px-6 w-full">
        <div className="bento-card p-6 sm:p-9 shadow-xl">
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
                  ? 'Coba Keyword Explorer Gratis'
                  : 'Try Keyword Explorer Free'
                : lang === 'id'
                ? 'Audit SEO & Kecepatan Website Secara Langsung'
                : 'Audit Any Website Speed & SEO Live'}
            </h2>
          </div>

          {activeTab === 'keyword' ? (
            <form onSubmit={handleKeywordSubmit} className="flex flex-col items-center gap-4">
              <div className="w-full grid grid-cols-1 md:grid-cols-12 gap-3">
                <div className="md:col-span-7">
                  <label className="block text-[11px] font-medium text-[var(--text-secondary)] mb-1.5">
                    {lang === 'id' ? 'Masukkan kata kunci *' : 'Enter a keyword *'}
                  </label>
                  <input
                    type="text"
                    required
                    value={kwInput}
                    onChange={(e) => setKwInput(e.target.value)}
                    placeholder={lang === 'id' ? 'Contoh: produk, jasa, atau topik bisnis Anda...' : 'e.g. your product, service, or business topic...'}
                    className="w-full px-4 py-3 rounded-2xl bg-[var(--surface-subtle)] border border-[var(--border-hairline)] text-sm focus:outline-none focus:ring-2 focus:ring-[#0071e3]"
                  />
                </div>
                <div className="md:col-span-5">
                  <label className="block text-[11px] font-medium text-[var(--text-secondary)] mb-1.5">
                    {lang === 'id' ? 'Pilih negara / lokasi' : 'Select country / locale'}
                  </label>
                  <select
                    value={countryCode}
                    onChange={(e) => setCountryCode(e.target.value)}
                    className="w-full px-4 py-3 rounded-2xl bg-[var(--surface-subtle)] border border-[var(--border-hairline)] text-sm focus:outline-none focus:ring-2 focus:ring-[#0071e3]"
                  >
                    <optgroup label={lang === 'id' ? 'Asia (Fokus Utama)' : 'Asia (Primary Focus)'}>
                      {asiaCountries.map((c) => (
                        <option key={c.code} value={c.code}>
                          {c.label}
                        </option>
                      ))}
                    </optgroup>
                    <optgroup label={lang === 'id' ? 'Global' : 'Global'}>
                      {globalCountries.map((c) => (
                        <option key={c.code} value={c.code}>
                          {c.label}
                        </option>
                      ))}
                    </optgroup>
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
              {auditError && <p className="text-xs text-rose-500 font-medium">{auditError}</p>}
            </form>
          )}
        </div>
      </section>

      {/* Results Section (Only shown after user searches) */}
      {(activeTab === 'keyword' && kwResult) || (activeTab === 'audit' && auditResult) ? (
        <section className="max-w-[1040px] mx-auto px-4 sm:px-6 pt-12 pb-6 w-full">
          {activeTab === 'keyword' && kwResult ? (
            <div className="flex flex-col gap-6">
              <div className="text-center">
                <div className="text-xs uppercase tracking-wider text-[var(--text-tertiary)] font-medium">
                  {lang === 'id' ? 'Menampilkan hasil untuk' : 'Showing results for'} ({countryCode})
                </div>
                <div className="text-2xl sm:text-3xl font-semibold tracking-tight text-[var(--accent-text)] mt-1">
                  {kwResult.query}
                </div>
              </div>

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
                      ? 'Estimasi jumlah pencarian per bulan.'
                      : 'Estimated monthly search volume.'}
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
                      ? 'Persentase klik organik yang tersedia di SERP.'
                      : 'Estimated clicks available to organic results.'}
                  </p>
                </div>

                <div className="bento-card p-6 flex flex-col justify-between gap-3">
                  <span className="text-sm font-medium text-[var(--text-secondary)]">Difficulty (KD)</span>
                  <div className="flex items-center gap-3.5">
                    <RingGauge value={kdValue} color={kdColor} />
                    <span className="text-4xl font-semibold tracking-tight tabular-nums">{kdValue}</span>
                    <span className="px-2.5 py-0.5 rounded-full text-[11px] font-semibold bg-[var(--surface-subtle)]">
                      {kdLabel}
                    </span>
                  </div>
                  <p className="text-xs text-[var(--text-tertiary)]">
                    {lang === 'id'
                      ? 'Tingkat kesulitan masuk 10 besar Google.'
                      : 'Difficulty to rank in the Google top 10.'}
                  </p>
                </div>
              </div>

              <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 mt-2">
                <div className="lg:col-span-6 bento-card p-6 flex flex-col">
                  <h3 className="text-base font-semibold tracking-tight mb-4">Top Keyword Suggestions</h3>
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
                        ? 'Buat akun AMEX SEO gratis untuk membuka seluruh data riset & Rank Tracker.'
                        : 'Create a free AMEX SEO account to unlock full research & Rank Tracker.'}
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
          ) : auditResult ? (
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
      ) : null}

      {/* Ahrefs-Inspired Authority & Metrics Bar */}
      <section className="max-w-[1040px] mx-auto px-4 sm:px-6 pt-14 pb-6 w-full">
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4 text-center">
          <div className="bento-card p-5">
            <div className="text-2xl font-semibold tracking-tight tabular-nums">28+</div>
            <div className="text-xs text-[var(--text-secondary)] mt-1">
              {lang === 'id' ? 'Negara Asia & Global' : 'Asia & Global Markets'}
            </div>
          </div>
          <div className="bento-card p-5">
            <div className="text-2xl font-semibold tracking-tight tabular-nums">&lt; 30ms</div>
            <div className="text-xs text-[var(--text-secondary)] mt-1">
              {lang === 'id' ? 'Edge Cloudflare APAC' : 'Cloudflare APAC Edge'}
            </div>
          </div>
          <div className="bento-card p-5">
            <div className="text-2xl font-semibold tracking-tight tabular-nums">25K/day</div>
            <div className="text-xs text-[var(--text-secondary)] mt-1">
              {lang === 'id' ? 'Google PageSpeed Live' : 'Live PageSpeed Checks'}
            </div>
          </div>
          <div className="bento-card p-5">
            <div className="text-2xl font-semibold tracking-tight">Cookie-Free</div>
            <div className="text-xs text-[var(--text-secondary)] mt-1">
              {lang === 'id' ? 'Privasi Aman & AI Ready' : 'Privacy-First & AI Ready'}
            </div>
          </div>
        </div>
      </section>

      {/* Ahrefs-Inspired Alternating Split Feature Sections */}
      <section id="features" className="max-w-[1080px] mx-auto px-4 sm:px-6 py-16 flex flex-col gap-16 w-full">
        {/* Split 1 */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-center">
          <div className="lg:col-span-6 flex flex-col gap-4">
            <span className="text-xs font-semibold uppercase tracking-wider text-[#0071e3]">
              Keywords & GEO Intelligence
            </span>
            <h2 className="text-3xl font-semibold tracking-tight leading-tight">
              {lang === 'id'
                ? 'Temukan keyword yang dicari pasar Indonesia & Asia.'
                : 'Find keywords your Asian & global audience actually searches.'}
            </h2>
            <p className="text-sm text-[var(--text-secondary)] leading-relaxed">
              {lang === 'id'
                ? 'Bukan cuma volume — dapatkan rating frekuensi (Sangat Sering / Sering / Jarang), pertanyaan Google untuk Featured Snippet, serta clustering topik otomatis.'
                : 'Go beyond raw volume with frequency ratings, Featured Snippet questions, and automated topic clustering built for fast content planning.'}
            </p>
            <ul className="flex flex-col gap-2 text-sm text-[var(--text-primary)] mt-1">
              <li className="flex items-center gap-2">
                <CheckCircle2 className="w-4 h-4 text-emerald-500 shrink-0" />
                {lang === 'id' ? 'Terms Match, Phrase Match & Questions' : 'Terms Match, Phrase Match & Questions'}
              </li>
              <li className="flex items-center gap-2">
                <CheckCircle2 className="w-4 h-4 text-emerald-500 shrink-0" />
                {lang === 'id' ? 'Tagging intent & Keyword Cluster otomatis' : 'Automated intent tagging & Keyword Clusters'}
              </li>
              <li className="flex items-center gap-2">
                <CheckCircle2 className="w-4 h-4 text-emerald-500 shrink-0" />
                {lang === 'id' ? 'Export CSV & kirim langsung ke Rank Tracker' : 'Export CSV & send directly to Rank Tracker'}
              </li>
            </ul>
          </div>
          <div className="lg:col-span-6 bento-card p-6 bg-[var(--surface-elevated)]">
            <div className="flex items-center justify-between text-xs text-[var(--text-tertiary)] mb-4">
              <span>AMEX SEO • Keywords Explorer</span>
              <span className="px-2 py-0.5 rounded-full bg-emerald-500/12 text-emerald-600 font-medium">
                ID / APAC
              </span>
            </div>
            <div className="flex flex-col gap-2.5">
              {[
                { kw: 'platform seo terbaik indonesia', vol: '12.4K', r: 'Sangat Sering', kd: '32' },
                { kw: 'cara audit website google pagespeed', vol: '6.8K', r: 'Sering', kd: '24' },
                { kw: 'apa itu geo generative engine optimization', vol: '3.1K', r: 'Sering', kd: '19' },
              ].map((item) => (
                <div
                  key={item.kw}
                  className="p-3.5 rounded-2xl bg-[var(--surface-subtle)] flex items-center justify-between gap-2 text-xs"
                >
                  <div className="min-w-0">
                    <div className="font-medium text-[var(--text-primary)] truncate">{item.kw}</div>
                    <span className="text-[10px] text-[var(--text-tertiary)]">{item.r}</span>
                  </div>
                  <div className="flex items-center gap-2 shrink-0 tabular-nums">
                    <span className="font-semibold">{item.vol}</span>
                    <span className="px-2 py-0.5 rounded-full bg-emerald-500/12 text-emerald-600 font-semibold">
                      KD {item.kd}
                    </span>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>

        {/* Split 2 (Reversed) */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-center">
          <div className="lg:col-span-6 order-2 lg:order-1 bento-card p-6 bg-[var(--surface-elevated)]">
            <div className="flex items-center justify-between text-xs text-[var(--text-tertiary)] mb-4">
              <span className="inline-flex items-center gap-1.5">
                <Bot className="w-4 h-4 text-violet-500" />
                AI Search Visibility
              </span>
              <span className="px-2 py-0.5 rounded-full bg-violet-500/12 text-violet-600 font-medium">
                Live
              </span>
            </div>
            <div className="flex flex-col gap-3">
              {[
                { name: 'ChatGPT Referral', pct: 58, delta: '+68%' },
                { name: 'Perplexity AI', pct: 36, delta: '+54%' },
                { name: 'Google Gemini', pct: 24, delta: '+42%' },
              ].map((src) => (
                <div key={src.name} className="flex flex-col gap-1">
                  <div className="flex justify-between text-xs">
                    <span className="font-medium">{src.name}</span>
                    <span className="text-emerald-600 font-semibold">{src.delta}</span>
                  </div>
                  <div className="h-2 rounded-full bg-[var(--surface-subtle)] overflow-hidden">
                    <div
                      className="h-full rounded-full bg-gradient-to-r from-[#0071e3] to-violet-500"
                      style={{ width: `${src.pct}%` }}
                    />
                  </div>
                </div>
              ))}
            </div>
          </div>
          <div className="lg:col-span-6 order-1 lg:order-2 flex flex-col gap-4">
            <span className="text-xs font-semibold uppercase tracking-wider text-violet-600 dark:text-violet-400">
              AI Search & Cookie-Free Analytics
            </span>
            <h2 className="text-3xl font-semibold tracking-tight leading-tight">
              {lang === 'id'
                ? 'Pantau trafik dari AI Search & Google tanpa cookie.'
                : 'Track AI Search & Google traffic without a single cookie.'}
            </h2>
            <p className="text-sm text-[var(--text-secondary)] leading-relaxed">
              {lang === 'id'
                ? 'Pasang 1 baris script ringan (~2 KB) di website Anda. Data kunjungan langsung tersimpan aman di Cloudflare D1 lengkap dengan deteksi referral AI.'
                : 'Drop one tiny (~2 KB) script onto your site. Events stream into Cloudflare D1 with zero cookies and instant AI referral attribution.'}
            </p>
            <ul className="flex flex-col gap-2 text-sm text-[var(--text-primary)] mt-1">
              <li className="flex items-center gap-2">
                <Zap className="w-4 h-4 text-violet-500 shrink-0" />
                {lang === 'id' ? 'Tidak memperlambat Core Web Vitals' : 'Zero impact on Core Web Vitals'}
              </li>
              <li className="flex items-center gap-2">
                <Zap className="w-4 h-4 text-violet-500 shrink-0" />
                {lang === 'id' ? 'Otomatis mendeteksi ChatGPT, Perplexity & Gemini' : 'Automatic ChatGPT, Perplexity & Gemini attribution'}
              </li>
            </ul>
          </div>
        </div>
      </section>

      {/* Public API v1 Section (Developer, Agency & SaaS — SEO & GEO optimized) */}
      <section id="public-api" className="max-w-[1080px] mx-auto px-4 sm:px-6 py-16 w-full">
        <div className="text-center max-w-[700px] mx-auto mb-10">
          <span className="inline-flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-violet-600 dark:text-violet-400">
            <Code2 className="w-3.5 h-3.5" />
            AMEX SEO Public API v1
          </span>
          <h2 className="text-3xl sm:text-4xl font-semibold tracking-tight mt-2">
            {lang === 'id'
              ? 'Public SEO & GEO API untuk Developer & Agensi.'
              : 'Public SEO & GEO API for Developers & Agencies.'}
          </h2>
          <p className="text-sm text-[var(--text-secondary)] mt-2 leading-relaxed">
            {lang === 'id'
              ? 'Integrasikan data riset keyword Asia, skor GEO/AI Search, analitik social referral, dan YouTube SEO langsung ke aplikasi Anda. Mulai Rp50.000 untuk 5.000 kredit tanpa kartu kredit USD.'
              : 'Plug Asian keyword research, GEO/AI Search readiness, social referral analytics, and YouTube SEO straight into your apps. Pay-as-you-go from Rp50,000 for 5,000 credits.'}
          </p>
        </div>

        {/* 4 API Endpoint Cards */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {[
            {
              method: 'GET',
              path: '/api/v1/keywords',
              cost: lang === 'id' ? '1 kredit (Rp10)' : '1 credit (Rp10)',
              title: lang === 'id' ? 'Google Suggest & Keyword Asia' : 'Google Suggest & Asia Keywords',
              desc:
                lang === 'id'
                  ? 'Ambil saran kata kunci dan pertanyaan Google real-time untuk Indonesia (id-ID) dan negara Asia lainnya.'
                  : 'Fetch real-time Google Autocomplete keyword ideas and user questions for Indonesia and Asia.',
            },
            {
              method: 'POST',
              path: '/api/v1/geo-check',
              cost: lang === 'id' ? '3 kredit (Rp30)' : '3 credits (Rp30)',
              title: lang === 'id' ? 'AI Search & GEO Visibility Checker' : 'AI Search & GEO Visibility Checker',
              desc:
                lang === 'id'
                  ? 'Cek izin crawler AI (GPTBot, PerplexityBot, ClaudeBot, Google-Extended), JSON-LD, llms.txt, dan referral AI nyata.'
                  : 'Audit AI crawler access (GPTBot, PerplexityBot, ClaudeBot, Google-Extended), JSON-LD, llms.txt, and live AI referrals.',
            },
            {
              method: 'GET',
              path: '/api/v1/analytics',
              cost: lang === 'id' ? '1 kredit (Rp10)' : '1 credit (Rp10)',
              title: lang === 'id' ? 'Analytics + Social & AI Referrals' : 'Analytics + Social & AI Referrals',
              desc:
                lang === 'id'
                  ? 'Baca trafik cookie-free, negara teratas, AI referrals, dan trafik dari Threads, Instagram, TikTok, YouTube & Facebook.'
                  : 'Read cookie-free traffic, top countries, AI referrals, and social attribution from Threads, IG, TikTok, YouTube & Facebook.',
            },
            {
              method: 'GET',
              path: '/api/v1/youtube-seo',
              cost: lang === 'id' ? '2 kredit (Rp20)' : '2 credits (Rp20)',
              title: lang === 'id' ? 'YouTube SEO & Channel Stats' : 'YouTube SEO & Channel Stats',
              desc:
                lang === 'id'
                  ? 'Riset 10 video teratas, engagement rate, 15 SEO tags paling populer, dan statistik subscriber/views channel kompetitor.'
                  : 'Analyze top 10 videos, engagement rate, top 15 recurring SEO tags, and competitor channel stats.',
            },
          ].map((ep) => (
            <div key={ep.path} className="bento-card p-5 sm:p-6 flex flex-col justify-between gap-3">
              <div>
                <div className="flex items-center justify-between gap-2 mb-2.5">
                  <div className="inline-flex items-center gap-2 min-w-0">
                    <span
                      className={`px-2 py-0.5 rounded-md text-[10px] font-bold tracking-wide shrink-0 ${
                        ep.method === 'POST'
                          ? 'bg-violet-500/15 text-violet-600 dark:text-violet-400'
                          : 'bg-emerald-500/15 text-emerald-600 dark:text-emerald-400'
                      }`}
                    >
                      {ep.method}
                    </span>
                    <code className="text-xs font-mono font-semibold truncate">{ep.path}</code>
                  </div>
                  <span className="px-2.5 py-0.5 rounded-full text-[10px] font-semibold bg-[var(--accent-soft)] text-[var(--accent-text)] whitespace-nowrap shrink-0">
                    {ep.cost}
                  </span>
                </div>
                <h3 className="text-base font-semibold tracking-tight">{ep.title}</h3>
                <p className="text-xs text-[var(--text-secondary)] mt-1 leading-relaxed">{ep.desc}</p>
              </div>
            </div>
          ))}
        </div>

        {/* Why Use AMEX SEO API + Interactive Curl Preview */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 mt-6 items-stretch">
          <div className="lg:col-span-6 bento-card p-6 grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <CreditCard className="w-4 h-4 text-[#0071e3] mb-2" />
              <div className="text-sm font-semibold">
                {lang === 'id' ? 'Bayar Rupiah via QRIS' : 'Pay in IDR via QRIS'}
              </div>
              <p className="text-xs text-[var(--text-secondary)] mt-1">
                {lang === 'id'
                  ? 'Rp50.000 = 5.000 kredit tanpa masa kedaluwarsa & tanpa kartu kredit USD.'
                  : 'Rp50,000 = 5,000 never-expiring credits via Midtrans QRIS & VA.'}
              </p>
            </div>
            <div>
              <Zap className="w-4 h-4 text-emerald-500 mb-2" />
              <div className="text-sm font-semibold">
                {lang === 'id' ? 'Edge APAC Super Cepat' : 'Fast APAC Edge'}
              </div>
              <p className="text-xs text-[var(--text-secondary)] mt-1">
                {lang === 'id'
                  ? 'Berjalan di Cloudflare edge Singapura dengan latensi rendah untuk Indonesia & Asia.'
                  : 'Deployed on Cloudflare APAC edge for ultra-low latency across Asia.'}
              </p>
            </div>
            <div>
              <KeyRound className="w-4 h-4 text-violet-500 mb-2" />
              <div className="text-sm font-semibold">
                {lang === 'id' ? 'Keamanan SHA-256' : 'SHA-256 Key Security'}
              </div>
              <p className="text-xs text-[var(--text-secondary)] mt-1">
                {lang === 'id'
                  ? 'Wajib header x-api-key, key disimpan ter-hash & kuota terlindungi otomatis.'
                  : 'Strict x-api-key header auth, hashed keys, and automatic quota protection.'}
              </p>
            </div>
            <div>
              <Bot className="w-4 h-4 text-amber-500 mb-2" />
              <div className="text-sm font-semibold">
                {lang === 'id' ? 'SEO + GEO + Social' : 'SEO + GEO + Social'}
              </div>
              <p className="text-xs text-[var(--text-secondary)] mt-1">
                {lang === 'id'
                  ? 'Satu API lengkap untuk Google, AI Search, YouTube, dan trafik sosmed.'
                  : 'One unified API for Google, AI Search, YouTube, and social attribution.'}
              </p>
            </div>
          </div>

          <div className="lg:col-span-6 rounded-[24px] p-6 bg-[#1d1d1f] text-white border border-white/10 shadow-xl flex flex-col justify-between gap-4">
            <div>
              <div className="flex items-center justify-between text-xs text-white/70 mb-3">
                <span className="inline-flex items-center gap-1.5 font-medium text-white">
                  <Terminal className="w-3.5 h-3.5 text-[#409cff]" />
                  Quick Start (cURL)
                </span>
                <button
                  type="button"
                  onClick={copyCurl}
                  className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-white/10 hover:bg-white/20 text-[11px] font-medium transition"
                >
                  {apiCopied ? <Check className="w-3 h-3" /> : <Copy className="w-3 h-3" />}
                  {apiCopied ? 'Copied' : 'Copy'}
                </button>
              </div>
              <pre className="text-[11px] sm:text-xs font-mono text-white/90 overflow-x-auto leading-relaxed">
                <code>{sampleCurl}</code>
              </pre>
            </div>
            <div className="flex flex-wrap items-center justify-between gap-3 pt-3 border-t border-white/10">
              <span className="text-[11px] text-white/60">
                {lang === 'id' ? 'Kredit aktif otomatis setelah bayar' : 'Credits activate instantly after payment'}
              </span>
              <button
                type="button"
                onClick={() => {
                  (window as unknown as { amexSeo?: { track?: (e: string) => void } }).amexSeo?.track?.('klik_topup_api');
                  router.push(user ? '/billing' : `/login?next=${encodeURIComponent('/billing')}`);
                }}
                className="px-4 py-2 rounded-full bg-[#0071e3] hover:bg-[#0077ed] text-white text-xs font-medium inline-flex items-center gap-1.5 transition"
              >
                {lang === 'id' ? 'Top-Up Kredit API (Rp50.000)' : 'Get API Credits (Rp50,000)'}
                <ArrowRight className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>
        </div>
      </section>

      {/* Pricing Section (Free / Pro / Agency — Midtrans QRIS & VA) */}
      <section id="pricing" className="max-w-[1080px] mx-auto px-4 sm:px-6 py-16 w-full">
        <div className="text-center max-w-[620px] mx-auto mb-10">
          <span className="text-xs font-semibold uppercase tracking-wider text-[#0071e3]">
            {lang === 'id' ? 'Harga Transparan' : 'Simple Pricing'}
          </span>
          <h2 className="text-3xl sm:text-4xl font-semibold tracking-tight mt-2">
            {lang === 'id' ? 'Pilih paket sesuai pertumbuhan Anda.' : 'Pick the plan that fits your growth.'}
          </h2>
          <p className="text-sm text-[var(--text-secondary)] mt-2">
            {lang === 'id'
              ? 'Pembayaran aman via Midtrans (QRIS, Virtual Account, E-Wallet) oleh PT KASIO KARYA BANGSA.'
              : 'Secure payments via Midtrans (QRIS, Virtual Account, E-Wallet) operated by PT KASIO KARYA BANGSA.'}
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-5 items-stretch">
          {PLANS.map((plan) => (
            <div
              key={plan.id}
              className={`bento-card p-6 sm:p-7 flex flex-col justify-between gap-6 ${
                plan.highlighted
                  ? 'ring-2 ring-[#0071e3] bg-[var(--surface-elevated)] shadow-2xl'
                  : ''
              }`}
            >
              <div className="flex flex-col gap-4">
                <div className="flex items-center justify-between">
                  <h3 className="text-lg font-semibold tracking-tight">{plan.name}</h3>
                  {plan.highlighted && (
                    <span className="px-2.5 py-0.5 rounded-full text-[10px] font-semibold bg-[#0071e3] text-white">
                      {lang === 'id' ? 'Paling Populer' : 'Most Popular'}
                    </span>
                  )}
                </div>
                <div className="flex items-baseline gap-1">
                  <span className="text-3xl sm:text-4xl font-semibold tracking-tight tabular-nums">
                    {lang === 'id' ? plan.priceLabelId : plan.priceLabelEn}
                  </span>
                  <span className="text-xs text-[var(--text-tertiary)]">
                    / {lang === 'id' ? 'bulan' : 'month'}
                  </span>
                </div>
                <p className="text-xs text-[var(--text-secondary)] leading-relaxed">
                  {lang === 'id' ? plan.descId : plan.descEn}
                </p>
                <ul className="flex flex-col gap-2.5 text-xs text-[var(--text-primary)] pt-2 border-t border-[var(--border-hairline)]">
                  {(lang === 'id' ? plan.featuresId : plan.featuresEn).map((feat) => (
                    <li key={feat} className="flex items-start gap-2">
                      <CheckCircle2 className="w-4 h-4 text-emerald-500 shrink-0 mt-0.5" />
                      <span>{feat}</span>
                    </li>
                  ))}
                </ul>
              </div>
              <button
                type="button"
                disabled={busyPlan === plan.id}
                onClick={() => handleSelectPlan(plan.id)}
                className={`w-full py-2.5 rounded-full text-sm font-medium text-center transition disabled:opacity-60 ${
                  plan.highlighted
                    ? 'bg-[#0071e3] hover:bg-[#0077ed] text-white shadow-sm'
                    : 'bg-[var(--surface-subtle)] hover:bg-[var(--surface-hover)] text-[var(--text-primary)]'
                }`}
              >
                {busyPlan === plan.id
                  ? lang === 'id'
                    ? 'Membuka Midtrans...'
                    : 'Opening Midtrans...'
                  : plan.id === 'free'
                  ? lang === 'id'
                    ? 'Mulai Gratis'
                    : 'Start Free'
                  : lang === 'id'
                  ? `Pilih ${plan.name}`
                  : `Choose ${plan.name}`}
              </button>
            </div>
          ))}
        </div>
      </section>

      {/* GEO-Friendly FAQ Section */}
      <section id="faq" className="max-w-[820px] mx-auto px-4 sm:px-6 py-12 w-full">
        <h2 className="text-2xl sm:text-3xl font-semibold tracking-tight text-center mb-8">
          {lang === 'id' ? 'Pertanyaan yang Sering Diajukan' : 'Frequently Asked Questions'}
        </h2>
        <div className="flex flex-col gap-3">
          {faqs.map((item) => (
            <div key={item.q} className="bento-card p-5 sm:p-6">
              <h3 className="text-sm sm:text-base font-semibold tracking-tight">{item.q}</h3>
              <p className="text-xs sm:text-sm text-[var(--text-secondary)] mt-2 leading-relaxed">
                {item.a}
              </p>
            </div>
          ))}
        </div>
      </section>

      {/* Ahrefs-Inspired High-Contrast Closing CTA */}
      <section className="max-w-[1040px] mx-auto px-4 sm:px-6 pt-8 pb-20 w-full">
        <div className="rounded-[32px] bg-[#1d1d1f] text-white p-10 sm:p-14 text-center flex flex-col items-center gap-5 shadow-2xl">
          <h2 className="text-3xl sm:text-4xl font-semibold tracking-tight max-w-[600px]">
            {lang === 'id'
              ? 'Siap menaikkan trafik organik & AI Search Anda?'
              : 'Ready to grow your organic & AI Search traffic?'}
          </h2>
          <p className="text-sm text-white/70 max-w-[500px]">
            {lang === 'id'
              ? 'Gabung bersama bisnis dan agensi di Indonesia & Asia yang mengandalkan AMEX SEO.'
              : 'Join businesses and agencies across Indonesia & Asia growing with AMEX SEO.'}
          </p>
          <Link
            href="/login"
            onClick={() => {
              (window as unknown as { amexSeo?: { track?: (e: string) => void } }).amexSeo?.track?.('klik_daftar');
            }}
            className="px-7 py-3 rounded-full bg-[#0071e3] hover:bg-[#0077ed] text-white text-sm font-medium inline-flex items-center gap-2 transition shadow-lg"
          >
            {lang === 'id' ? 'Mulai Gratis Sekarang' : 'Start Free Now'}
            <ArrowRight className="w-4 h-4" />
          </Link>
        </div>
      </section>

      {/* Minimal Apple Footer */}
      <footer className="mt-auto border-t border-[var(--border-hairline)] glass-panel">
        <div className="max-w-[1200px] mx-auto px-4 sm:px-6 py-8 flex flex-wrap items-center justify-between gap-4 text-xs text-[var(--text-tertiary)]">
          <div className="flex flex-col sm:flex-row sm:items-center gap-1 sm:gap-2">
            <span className="flex items-center gap-2 font-medium text-[var(--text-primary)]">
              <img
                src="/logo.jpg"
                alt="AMEX SEO"
                className="w-5 h-5 rounded-md object-cover shadow-sm"
              />
              AMEX SEO © 2026
            </span>
            <span className="hidden sm:inline opacity-40">•</span>
            <span>
              {lang === 'id'
                ? 'Produk digital di bawah naungan PT KASIO KARYA BANGSA'
                : 'A digital product operated by PT KASIO KARYA BANGSA'}
            </span>
          </div>
          <div className="flex flex-wrap items-center gap-4 sm:gap-5">
            <Link href="/blog" className="hover:text-[var(--text-primary)] transition">
              Blog
            </Link>
            <Link href="/learn" className="hover:text-[var(--text-primary)] transition">
              Learn
            </Link>
            <a href="#public-api" className="hover:text-[var(--text-primary)] transition">
              Public API
            </a>
            <a
              href="mailto:halo@amexseo.my.id"
              className="font-medium text-[var(--accent-text)] hover:underline"
            >
              halo@amexseo.my.id
            </a>
            <Link href="/privacy" className="hover:text-[var(--text-primary)] transition">
              {lang === 'id' ? 'Privasi' : 'Privacy'}
            </Link>
            <Link href="/terms" className="hover:text-[var(--text-primary)] transition">
              {lang === 'id' ? 'Syarat & Ketentuan' : 'Terms'}
            </Link>
            <Link href="/refund" className="hover:text-[var(--text-primary)] transition">
              Refund
            </Link>
            <a href="#faq" className="hover:text-[var(--text-primary)] transition">
              FAQ
            </a>
          </div>
        </div>
      </footer>
    </div>
  );
}
