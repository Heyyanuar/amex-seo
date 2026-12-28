'use client';

import React, { useCallback, useEffect, useState } from 'react';
import { KeyRound, Plus, Trash2, Copy, Check, Terminal } from 'lucide-react';
import { AppShell } from '@/components/AppShell';
import { useApp } from '@/components/AppProvider';
import { isSuperadminEmail } from '@/lib/admin';

interface ApiKeyItem {
  id: string;
  name: string;
  keyPrefix: string;
  plan: string;
  quotaLimit: number;
  quotaUsed: number;
  active: boolean;
  createdAt: string;
}

function DevelopersContent() {
  const { user, lang, showToast } = useApp();
  const [keys, setKeys] = useState<ApiKeyItem[]>([]);
  const [, setStorage] = useState<'d1' | 'memory'>('memory');
  const [name, setName] = useState('');
  const [plan, setPlan] = useState<'free' | 'pro' | 'agency'>('free');
  const [createdKey, setCreatedKey] = useState<string | null>(null);
  const [copied, setCopied] = useState<string | null>(null);

  const loadKeys = useCallback(async () => {
    const qs = user?.email ? `?ownerEmail=${encodeURIComponent(user.email)}` : '';
    const res = await fetch(`/api/keys${qs}`);
    const json = await res.json();
    setKeys(json.keys || []);
    if (json.storage) setStorage(json.storage);
  }, [user?.email]);

  useEffect(() => {
    loadKeys();
  }, [loadKeys]);

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim()) return;
    const res = await fetch('/api/keys', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ name: name.trim(), plan, ownerEmail: user?.email || null }),
    });
    const json = await res.json();
    if (json.rawKey) {
      setCreatedKey(json.rawKey);
      setName('');
      await loadKeys();
      showToast(lang === 'id' ? 'API Key baru dibuat!' : 'New API Key created!');
    }
  };

  const handleDelete = async (id: string) => {
    await fetch(`/api/keys?id=${id}`, { method: 'DELETE' });
    await loadKeys();
    showToast(lang === 'id' ? 'API Key dihapus' : 'API Key revoked');
  };

  const copyText = async (text: string, label: string) => {
    try {
      await navigator.clipboard.writeText(text);
      setCopied(label);
      setTimeout(() => setCopied(null), 1800);
    } catch {}
  };

  const baseUrl = 'https://amexseo.my.id';

  const curlAudit = `curl -X POST ${baseUrl}/api/audit-live \\
  -H "Content-Type: application/json" \\
  -H "x-api-key: YOUR_AMEX_API_KEY" \\
  -d '{"url":"https://example.com"}'`;

  const curlCluster = `curl -X POST ${baseUrl}/api/cluster \\
  -H "Content-Type: application/json" \\
  -H "x-api-key: YOUR_AMEX_API_KEY" \\
  -d '{"keywords":["aplikasi kasir gratis","cara pakai aplikasi kasir","aplikasi kasir terbaik"]}'`;

  const curlKeywordsV1 = `curl "${baseUrl}/api/v1/keywords?q=aplikasi+kasir&hl=id&gl=ID" \\
  -H "x-api-key: YOUR_AMEX_API_KEY"`;

  const curlGeoV1 = `curl -X POST ${baseUrl}/api/v1/geo-check \\
  -H "Content-Type: application/json" \\
  -H "x-api-key: YOUR_AMEX_API_KEY" \\
  -d '{"domain":"kasio.id"}'`;

  const curlAnalyticsV1 = `curl "${baseUrl}/api/v1/analytics?site=kasio.id&days=30" \\
  -H "x-api-key: YOUR_AMEX_API_KEY"`;

  const curlYoutubeV1 = `curl "${baseUrl}/api/v1/youtube-seo?q=aplikasi+kasir&region=ID" \\
  -H "x-api-key: YOUR_AMEX_API_KEY"`;

  if (!isSuperadminEmail(user?.email)) {
    return (
      <div className="bento-card p-8 text-center">
        <KeyRound className="w-8 h-8 mx-auto text-[var(--text-tertiary)] mb-3" />
        <h1 className="text-lg font-semibold">
          {lang === 'id' ? 'Segera Hadir untuk Publik' : 'Coming Soon'}
        </h1>
        <p className="text-sm text-[var(--text-secondary)] mt-1">
          {lang === 'id'
            ? 'Manajemen Public API Keys saat ini sedang dalam tahap internal.'
            : 'Public API key management is currently in internal preview.'}
        </p>
      </div>
    );
  }

  return (
    <div className="flex flex-col gap-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="text-2xl sm:text-3xl font-semibold tracking-tight">
            {lang === 'id' ? 'Public API & API Keys' : 'Public API & API Keys'}
          </h1>
          <p className="text-sm text-[var(--text-secondary)] mt-1">
            {lang === 'id'
              ? 'Kelola kunci akses API (disimpan aman di Cloudflare D1 dengan hash SHA-256) dan dokumentasi endpoint.'
              : 'Manage API keys (stored securely in Cloudflare D1 with SHA-256 hashing) and endpoint docs.'}
          </p>
        </div>
      </div>

      {/* Create Key Form */}
      <div className="bento-card p-5 sm:p-6 flex flex-col gap-4">
        <h2 className="text-base font-semibold tracking-tight flex items-center gap-2">
          <KeyRound className="w-4 h-4 text-[#0071e3]" />
          {lang === 'id' ? 'Buat API Key Baru' : 'Generate New API Key'}
        </h2>
        <form onSubmit={handleCreate} className="flex flex-col sm:flex-row gap-3">
          <input
            type="text"
            required
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder={lang === 'id' ? 'Nama aplikasi / klien...' : 'App or client name...'}
            className="flex-1 px-4 py-2.5 rounded-full bg-[var(--surface-subtle)] border border-[var(--border-hairline)] text-sm focus:outline-none focus:ring-2 focus:ring-[#0071e3]"
          />
          <select
            value={plan}
            onChange={(e) => setPlan(e.target.value as 'free' | 'pro' | 'agency')}
            className="px-4 py-2.5 rounded-full bg-[var(--surface-subtle)] border border-[var(--border-hairline)] text-sm focus:outline-none"
          >
            <option value="free">Free (1,000 req/mo)</option>
            <option value="pro">Pro (10,000 req/mo)</option>
            <option value="agency">Agency (100,000 req/mo)</option>
          </select>
          <button
            type="submit"
            className="px-5 py-2.5 rounded-full bg-[#0071e3] hover:bg-[#0077ed] text-white text-sm font-medium inline-flex items-center justify-center gap-1.5 transition"
          >
            <Plus className="w-4 h-4" />
            {lang === 'id' ? 'Buat Key' : 'Create Key'}
          </button>
        </form>

        {createdKey && (
          <div className="p-4 rounded-2xl bg-emerald-500/10 border border-emerald-500/20 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div className="min-w-0">
              <div className="text-xs font-semibold text-emerald-700 dark:text-emerald-400">
                {lang === 'id'
                  ? 'Salin sekarang! Key lengkap ini hanya ditampilkan satu kali:'
                  : 'Copy now! This full key is only shown once:'}
              </div>
              <code className="text-xs font-mono break-all text-[var(--text-primary)]">{createdKey}</code>
            </div>
            <button
              type="button"
              onClick={() => copyText(createdKey, 'new')}
              className="px-4 py-2 rounded-full text-xs font-medium bg-emerald-600 text-white hover:bg-emerald-700 inline-flex items-center gap-1.5 shrink-0"
            >
              {copied === 'new' ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
              {copied === 'new' ? 'Copied' : 'Copy'}
            </button>
          </div>
        )}
      </div>

      {/* API Keys Table */}
      <div className="bento-card p-5 sm:p-6">
        <h2 className="text-base font-semibold tracking-tight mb-4">
          {lang === 'id' ? 'Daftar API Key Aktif' : 'Active API Keys'}
        </h2>
        <div className="table-wrapper">
          <table className="text-sm">
            <thead>
              <tr className="text-left text-[11px] uppercase tracking-wider text-[var(--text-tertiary)] border-b border-[var(--border-hairline)]">
                <th className="py-2.5 pr-4 font-medium">Name</th>
                <th className="py-2.5 px-3 font-medium">Prefix</th>
                <th className="py-2.5 px-3 font-medium">Plan</th>
                <th className="py-2.5 px-3 font-medium text-right">Quota</th>
                <th className="py-2.5 pl-3 font-medium" />
              </tr>
            </thead>
            <tbody className="divide-y divide-[var(--border-hairline)]">
              {keys.map((k) => (
                <tr key={k.id}>
                  <td className="py-3 pr-4 font-medium">{k.name}</td>
                  <td className="py-3 px-3 font-mono text-xs text-[var(--text-secondary)]">{k.keyPrefix}</td>
                  <td className="py-3 px-3">
                    <span className="px-2.5 py-0.5 rounded-full text-[10px] font-semibold uppercase bg-[var(--accent-soft)] text-[var(--accent-text)]">
                      {k.plan}
                    </span>
                  </td>
                  <td className="py-3 px-3 text-right text-xs tabular-nums text-[var(--text-secondary)]">
                    {k.quotaUsed.toLocaleString()} / {k.quotaLimit.toLocaleString()}
                  </td>
                  <td className="py-3 pl-3 text-right">
                    <button
                      type="button"
                      onClick={() => handleDelete(k.id)}
                      className="p-1.5 rounded-lg text-[var(--text-tertiary)] hover:text-rose-500 hover:bg-rose-500/10 transition"
                      aria-label="Revoke key"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </td>
                </tr>
              ))}
              {keys.length === 0 && (
                <tr>
                  <td colSpan={5} className="py-8 text-center text-sm text-[var(--text-tertiary)]">
                    {lang === 'id' ? 'Belum ada API Key yang dibuat.' : 'No API keys created yet.'}
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Pay-as-you-go Credit Model */}
      <div className="bento-card p-5 sm:p-6 flex flex-col gap-3">
        <h2 className="text-base font-semibold tracking-tight">
          {lang === 'id' ? 'Skema Kredit Pay-as-you-go (Rp50.000 = 5.000 Kredit)' : 'Pay-as-you-go Credit Pricing'}
        </h2>
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-xs">
          <div className="p-3 rounded-2xl bg-[var(--surface-subtle)] border border-[var(--border-hairline)]">
            <div className="font-semibold">Keyword Suggest</div>
            <div className="text-[var(--text-secondary)] mt-0.5">1 kredit / req (Rp10)</div>
          </div>
          <div className="p-3 rounded-2xl bg-[var(--surface-subtle)] border border-[var(--border-hairline)]">
            <div className="font-semibold">Analytics Reader</div>
            <div className="text-[var(--text-secondary)] mt-0.5">1 kredit / req (Rp10)</div>
          </div>
          <div className="p-3 rounded-2xl bg-[var(--surface-subtle)] border border-[var(--border-hairline)]">
            <div className="font-semibold">Keyword Cluster</div>
            <div className="text-[var(--text-secondary)] mt-0.5">1 kredit / req (Rp10)</div>
          </div>
          <div className="p-3 rounded-2xl bg-[var(--surface-subtle)] border border-[var(--border-hairline)]">
            <div className="font-semibold">GEO / AI Check</div>
            <div className="text-[var(--text-secondary)] mt-0.5">3 kredit / req (Rp30)</div>
          </div>
        </div>
      </div>

      {/* API Quick Docs */}
      <div className="bento-card p-5 sm:p-6 flex flex-col gap-4">
        <h2 className="text-base font-semibold tracking-tight flex items-center gap-2">
          <Terminal className="w-4 h-4 text-violet-500" />
          {lang === 'id' ? 'Contoh Penggunaan Public API v1' : 'Public API v1 Quick Reference'}
        </h2>

        <div className="flex flex-col gap-2">
          <div className="flex items-center justify-between text-xs font-medium">
            <span>GET /api/v1/keywords — Google Suggest Indonesia & Asia (1 credit)</span>
            <button type="button" onClick={() => copyText(curlKeywordsV1, 'kwv1')} className="text-[var(--accent-text)] inline-flex items-center gap-1">
              {copied === 'kwv1' ? <Check className="w-3 h-3" /> : <Copy className="w-3 h-3" />} Copy
            </button>
          </div>
          <pre className="p-3.5 rounded-2xl bg-[var(--surface-subtle)] border border-[var(--border-hairline)] text-xs font-mono overflow-x-auto">
            <code>{curlKeywordsV1}</code>
          </pre>
        </div>

        <div className="flex flex-col gap-2">
          <div className="flex items-center justify-between text-xs font-medium">
            <span>POST /api/v1/geo-check — AI Search & GEO Visibility (3 credits)</span>
            <button type="button" onClick={() => copyText(curlGeoV1, 'geov1')} className="text-[var(--accent-text)] inline-flex items-center gap-1">
              {copied === 'geov1' ? <Check className="w-3 h-3" /> : <Copy className="w-3 h-3" />} Copy
            </button>
          </div>
          <pre className="p-3.5 rounded-2xl bg-[var(--surface-subtle)] border border-[var(--border-hairline)] text-xs font-mono overflow-x-auto">
            <code>{curlGeoV1}</code>
          </pre>
        </div>

        <div className="flex flex-col gap-2">
          <div className="flex items-center justify-between text-xs font-medium">
            <span>GET /api/v1/analytics — Cookie-Free Analytics & Social/AI Referrals (1 credit)</span>
            <button type="button" onClick={() => copyText(curlAnalyticsV1, 'anav1')} className="text-[var(--accent-text)] inline-flex items-center gap-1">
              {copied === 'anav1' ? <Check className="w-3 h-3" /> : <Copy className="w-3 h-3" />} Copy
            </button>
          </div>
          <pre className="p-3.5 rounded-2xl bg-[var(--surface-subtle)] border border-[var(--border-hairline)] text-xs font-mono overflow-x-auto">
            <code>{curlAnalyticsV1}</code>
          </pre>
        </div>

        <div className="flex flex-col gap-2">
          <div className="flex items-center justify-between text-xs font-medium">
            <span>GET /api/v1/youtube-seo — YouTube Keyword, Tags & Channel Stats (2 credits)</span>
            <button type="button" onClick={() => copyText(curlYoutubeV1, 'ytv1')} className="text-[var(--accent-text)] inline-flex items-center gap-1">
              {copied === 'ytv1' ? <Check className="w-3 h-3" /> : <Copy className="w-3 h-3" />} Copy
            </button>
          </div>
          <pre className="p-3.5 rounded-2xl bg-[var(--surface-subtle)] border border-[var(--border-hairline)] text-xs font-mono overflow-x-auto">
            <code>{curlYoutubeV1}</code>
          </pre>
        </div>

        <div className="flex flex-col gap-2">
          <div className="flex items-center justify-between text-xs font-medium">
            <span>POST /api/audit-live — Live Site Audit Crawler</span>
            <button
              type="button"
              onClick={() => copyText(curlAudit, 'audit')}
              className="text-[var(--accent-text)] inline-flex items-center gap-1"
            >
              {copied === 'audit' ? <Check className="w-3 h-3" /> : <Copy className="w-3 h-3" />}
              Copy
            </button>
          </div>
          <pre className="p-3.5 rounded-2xl bg-[var(--surface-subtle)] border border-[var(--border-hairline)] text-xs font-mono overflow-x-auto">
            <code>{curlAudit}</code>
          </pre>
        </div>

        <div className="flex flex-col gap-2">
          <div className="flex items-center justify-between text-xs font-medium">
            <span>POST /api/cluster — Keyword Clustering & Intent</span>
            <button
              type="button"
              onClick={() => copyText(curlCluster, 'cluster')}
              className="text-[var(--accent-text)] inline-flex items-center gap-1"
            >
              {copied === 'cluster' ? <Check className="w-3 h-3" /> : <Copy className="w-3 h-3" />}
              Copy
            </button>
          </div>
          <pre className="p-3.5 rounded-2xl bg-[var(--surface-subtle)] border border-[var(--border-hairline)] text-xs font-mono overflow-x-auto">
            <code>{curlCluster}</code>
          </pre>
        </div>
      </div>
    </div>
  );
}

export default function DevelopersPage() {
  return (
    <AppShell>
      <DevelopersContent />
    </AppShell>
  );
}
