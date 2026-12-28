'use client';

import React, { useCallback, useEffect, useState } from 'react';
import { Users, Activity, ShieldAlert, Search, RefreshCw, Database, CreditCard, ExternalLink } from 'lucide-react';
import { AppShell } from '@/components/AppShell';
import { useApp } from '@/components/AppProvider';
import { isSuperadminEmail } from '@/lib/admin';

interface AdminOverview {
  storage: string;
  stats: {
    totalUsers: number;
    totalToolUses: number;
    totalLiveAudits: number;
    totalKeywordSearches: number;
  };
  users: {
    uid: string;
    email: string;
    display_name: string;
    role: string;
    plan?: string;
    created_at: string;
    last_login_at: string;
  }[];
  usage: {
    id: number;
    tool: string;
    target: string;
    user_email: string;
    locale: string | null;
    created_at: string;
  }[];
  audits: {
    id: number;
    url: string;
    status: number;
    ttfb_ms: number;
    health_score: number;
    issues_count: number;
    crawled_at: string;
  }[];
}

function fmtDate(iso: string) {
  try {
    return new Date(iso).toLocaleString('id-ID', {
      day: '2-digit',
      month: 'short',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    });
  } catch {
    return iso;
  }
}

function AdminContent() {
  const { user, lang } = useApp();
  const [data, setData] = useState<AdminOverview | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [payingTest, setPayingTest] = useState(false);
  const [testPayUrl, setTestPayUrl] = useState<string | null>(null);
  const [testPayError, setTestPayError] = useState<string | null>(null);

  const allowed = isSuperadminEmail(user?.email);

  const handleTestMidtrans = async () => {
    if (!user?.email) return;
    setPayingTest(true);
    setTestPayError(null);
    setTestPayUrl(null);
    try {
      const res = await fetch('/api/billing/create-transaction', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          plan: 'test',
          userEmail: user.email,
          userName: user.displayName,
          userUid: user.uid,
        }),
      });
      const json = await res.json();
      if (!res.ok || !json.redirectUrl) {
        setTestPayError(json.error || 'Gagal membuat transaksi Midtrans.');
      } else {
        setTestPayUrl(json.redirectUrl);
        window.open(json.redirectUrl, '_blank', 'noopener,noreferrer');
      }
    } catch {
      setTestPayError('Tidak dapat terhubung ke endpoint billing.');
    } finally {
      setPayingTest(false);
    }
  };

  const load = useCallback(async () => {
    if (!user?.email || !allowed) {
      setLoading(false);
      return;
    }
    setLoading(true);
    setError(null);
    try {
      const res = await fetch('/api/admin/overview', {
        headers: { 'x-user-email': user.email },
      });
      if (!res.ok) {
        setError('Akses ditolak.');
      } else {
        setData(await res.json());
      }
    } catch {
      setError('Gagal memuat data admin.');
    } finally {
      setLoading(false);
    }
  }, [user?.email, allowed]);

  useEffect(() => {
    load();
  }, [load]);

  if (!allowed) {
    return (
      <div className="bento-card p-10 text-center flex flex-col items-center gap-3">
        <ShieldAlert className="w-10 h-10 text-rose-500" />
        <h1 className="text-xl font-semibold">
          {lang === 'id' ? 'Akses Khusus Superadmin' : 'Superadmin Access Only'}
        </h1>
        <p className="text-sm text-[var(--text-secondary)]">
          {lang === 'id'
            ? 'Halaman ini hanya dapat diakses oleh akun superadmin AMEX SEO.'
            : 'This page is restricted to the AMEX SEO superadmin account.'}
        </p>
      </div>
    );
  }

  return (
    <div className="flex flex-col gap-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="text-2xl sm:text-3xl font-semibold tracking-tight">Superadmin Dashboard</h1>
          <p className="text-sm text-[var(--text-secondary)] mt-1">
            {lang === 'id'
              ? 'Pantau pengguna terdaftar, pemakaian Free SEO Tools, dan riwayat Live Site Audit secara real-time.'
              : 'Monitor registered users, Free SEO Tools activity, and Live Site Audit history in real time.'}
          </p>
        </div>
        <div className="flex items-center gap-2">
          <span className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs font-medium bg-emerald-500/12 text-emerald-700 dark:text-emerald-400">
            <Database className="w-3.5 h-3.5" />
            {data?.storage === 'd1' ? 'Cloudflare D1 (APAC)' : 'Memory'}
          </span>
          <button
            type="button"
            onClick={load}
            className="px-4 py-1.5 rounded-full text-xs font-medium bg-[var(--surface-card)] border border-[var(--border-hairline)] hover:bg-[var(--surface-subtle)] inline-flex items-center gap-1.5 transition"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} />
            Refresh
          </button>
        </div>
      </div>

      {error && (
        <div className="p-4 rounded-2xl bg-rose-500/10 text-rose-600 text-sm">{error}</div>
      )}

      {/* Midtrans Rp1 Live Test Card (Superadmin Only) */}
      <div className="bento-card p-5 sm:p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="flex flex-col gap-1">
          <h2 className="text-base font-semibold tracking-tight flex items-center gap-2">
            <CreditCard className="w-4 h-4 text-[#0071e3]" />
            Test Pembayaran Midtrans — Rp1
          </h2>
          <p className="text-xs text-[var(--text-secondary)]">
            Buat transaksi uji coba Rp1 (prefix <code className="font-mono">AMEX-TST-</code>) untuk scan QRIS & memastikan webhook berjalan normal.
          </p>
          {testPayError && (
            <p className="text-xs text-rose-500 font-medium mt-1">{testPayError}</p>
          )}
          {testPayUrl && (
            <a
              href={testPayUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="text-xs text-[var(--accent-text)] font-medium inline-flex items-center gap-1 mt-1 hover:underline"
            >
              Buka halaman pembayaran Midtrans Snap
              <ExternalLink className="w-3.5 h-3.5" />
            </a>
          )}
        </div>
        <button
          type="button"
          onClick={handleTestMidtrans}
          disabled={payingTest}
          className="px-5 py-2.5 rounded-full bg-[#0071e3] hover:bg-[#0077ed] text-white text-xs font-medium inline-flex items-center justify-center gap-2 shadow-sm transition shrink-0 disabled:opacity-60"
        >
          <CreditCard className="w-4 h-4" />
          {payingTest ? 'Membuat QR...' : 'Test Bayar Rp1'}
        </button>
      </div>

      {/* KPI Strip */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bento-card p-5">
          <div className="text-xs text-[var(--text-secondary)] mb-1 flex items-center gap-1.5">
            <Users className="w-3.5 h-3.5 text-[#0071e3]" />
            Total Users
          </div>
          <div className="text-3xl font-semibold tabular-nums">{data?.stats.totalUsers ?? '—'}</div>
        </div>
        <div className="bento-card p-5">
          <div className="text-xs text-[var(--text-secondary)] mb-1 flex items-center gap-1.5">
            <Activity className="w-3.5 h-3.5 text-emerald-500" />
            Free Tool Uses
          </div>
          <div className="text-3xl font-semibold tabular-nums">{data?.stats.totalToolUses ?? '—'}</div>
        </div>
        <div className="bento-card p-5">
          <div className="text-xs text-[var(--text-secondary)] mb-1 flex items-center gap-1.5">
            <Search className="w-3.5 h-3.5 text-violet-500" />
            Keyword Searches
          </div>
          <div className="text-3xl font-semibold tabular-nums">
            {data?.stats.totalKeywordSearches ?? '—'}
          </div>
        </div>
        <div className="bento-card p-5">
          <div className="text-xs text-[var(--text-secondary)] mb-1">Live Audits (D1)</div>
          <div className="text-3xl font-semibold tabular-nums">{data?.stats.totalLiveAudits ?? '—'}</div>
        </div>
      </div>

      {/* Registered Users Table */}
      <div className="bento-card p-5 sm:p-6">
        <h2 className="text-base font-semibold tracking-tight mb-4">
          {lang === 'id' ? 'Pengguna Terdaftar / Login' : 'Registered Users'}
        </h2>
        <div className="table-wrapper">
          <table className="text-sm">
            <thead>
              <tr className="text-left text-[11px] uppercase tracking-wider text-[var(--text-tertiary)] border-b border-[var(--border-hairline)]">
                <th className="py-2.5 pr-4 font-medium">Name</th>
                <th className="py-2.5 px-3 font-medium">Email</th>
                <th className="py-2.5 px-3 font-medium">Role</th>
                <th className="py-2.5 px-3 font-medium">Plan</th>
                <th className="py-2.5 px-3 font-medium">Created</th>
                <th className="py-2.5 pl-3 font-medium text-right">Last Login</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[var(--border-hairline)]">
              {(data?.users || []).map((u) => (
                <tr key={u.uid}>
                  <td className="py-3 pr-4 font-medium">{u.display_name}</td>
                  <td className="py-3 px-3 text-xs font-mono text-[var(--text-secondary)]">{u.email}</td>
                  <td className="py-3 px-3">
                    <span
                      className={`px-2 py-0.5 rounded-full text-[10px] font-semibold uppercase ${
                        u.role === 'superadmin'
                          ? 'bg-violet-500/15 text-violet-600 dark:text-violet-400'
                          : 'bg-[var(--surface-subtle)] text-[var(--text-secondary)]'
                      }`}
                    >
                      {u.role}
                    </span>
                  </td>
                  <td className="py-3 px-3">
                    <span className="px-2 py-0.5 rounded-full text-[10px] font-semibold uppercase bg-[var(--accent-soft)] text-[var(--accent-text)]">
                      {u.plan || 'free'}
                    </span>
                  </td>
                  <td className="py-3 px-3 text-xs text-[var(--text-tertiary)] tabular-nums">
                    {fmtDate(u.created_at)}
                  </td>
                  <td className="py-3 pl-3 text-xs text-right text-[var(--text-secondary)] tabular-nums">
                    {fmtDate(u.last_login_at)}
                  </td>
                </tr>
              ))}
              {(!data || data.users.length === 0) && (
                <tr>
                  <td colSpan={6} className="py-8 text-center text-sm text-[var(--text-tertiary)]">
                    Belum ada user tercatat.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Free Tool Usage & Audit History */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        <div className="lg:col-span-6 bento-card p-5 sm:p-6">
          <h2 className="text-base font-semibold tracking-tight mb-4">
            {lang === 'id' ? 'Aktivitas Free SEO Tools' : 'Free SEO Tools Activity'}
          </h2>
          <div className="flex flex-col divide-y divide-[var(--border-hairline)] max-h-[360px] overflow-y-auto">
            {(data?.usage || []).map((row) => (
              <div key={row.id} className="py-2.5 flex items-center justify-between gap-3 text-xs">
                <div className="min-w-0">
                  <div className="font-medium truncate">{row.target}</div>
                  <div className="text-[11px] text-[var(--text-tertiary)]">
                    {row.tool} • {row.user_email}
                  </div>
                </div>
                <span className="text-[11px] text-[var(--text-tertiary)] whitespace-nowrap tabular-nums">
                  {fmtDate(row.created_at)}
                </span>
              </div>
            ))}
            {(!data || data.usage.length === 0) && (
              <p className="py-6 text-center text-xs text-[var(--text-tertiary)]">
                Belum ada aktivitas free tools.
              </p>
            )}
          </div>
        </div>

        <div className="lg:col-span-6 bento-card p-5 sm:p-6">
          <h2 className="text-base font-semibold tracking-tight mb-4">
            {lang === 'id' ? 'Riwayat Live Site Audit' : 'Live Site Audit History'}
          </h2>
          <div className="flex flex-col divide-y divide-[var(--border-hairline)] max-h-[360px] overflow-y-auto">
            {(data?.audits || []).map((a) => (
              <div key={a.id} className="py-2.5 flex items-center justify-between gap-3 text-xs">
                <div className="min-w-0">
                  <div className="font-medium truncate font-mono">{a.url}</div>
                  <div className="text-[11px] text-[var(--text-tertiary)] tabular-nums">
                    HTTP {a.status} • {a.ttfb_ms}ms • {a.issues_count} issues
                  </div>
                </div>
                <span className="px-2.5 py-1 rounded-full bg-emerald-500/12 text-emerald-600 dark:text-emerald-400 font-semibold tabular-nums shrink-0">
                  {a.health_score}%
                </span>
              </div>
            ))}
            {(!data || data.audits.length === 0) && (
              <p className="py-6 text-center text-xs text-[var(--text-tertiary)]">
                Belum ada riwayat audit.
              </p>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}

export default function AdminPage() {
  return (
    <AppShell>
      <AdminContent />
    </AppShell>
  );
}
