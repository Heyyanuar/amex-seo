'use client';

import React, { useCallback, useEffect, useState } from 'react';
import { CreditCard, CheckCircle2, RefreshCw, ExternalLink, ShieldCheck, Mail } from 'lucide-react';
import { AppShell } from '@/components/AppShell';
import { useApp } from '@/components/AppProvider';
import { PLANS, SUPPORT_EMAIL, type PlanId } from '@/lib/plans';

interface TxItem {
  orderId: string;
  plan: string;
  amount: number;
  status: string;
  redirectUrl: string | null;
  createdAt: string;
  updatedAt: string;
}

function fmtIdr(n: number) {
  return `Rp${n.toLocaleString('id-ID')}`;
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

function BillingContent() {
  const { user, lang, showToast } = useApp();
  const [activePlan, setActivePlan] = useState<string>('free');
  const [apiCredits, setApiCredits] = useState<number>(0);
  const [txs, setTxs] = useState<TxItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [busyPlan, setBusyPlan] = useState<string | null>(null);
  const [verifyingId, setVerifyingId] = useState<string | null>(null);
  const [selectedPlanParam, setSelectedPlanParam] = useState<PlanId | null>(null);

  useEffect(() => {
    if (typeof window === 'undefined') return;
    const raw = new URLSearchParams(window.location.search).get('plan');
    if (raw === 'pro' || raw === 'agency') {
      setSelectedPlanParam(raw);
    }
  }, []);

  const loadBilling = useCallback(async () => {
    if (!user?.email) return;
    setLoading(true);
    try {
      const res = await fetch(`/api/billing/me?email=${encodeURIComponent(user.email)}`);
      const json = await res.json();
      setActivePlan(json.plan || 'free');
      setApiCredits(Number(json.apiCredits || 0));
      setTxs(json.transactions || []);
    } finally {
      setLoading(false);
    }
  }, [user?.email]);

  useEffect(() => {
    loadBilling();
  }, [loadBilling]);

  const handleCheckout = async (planId: PlanId | 'credits5k') => {
    if (!user?.email || planId === 'free') return;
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
      if (!res.ok || !json.redirectUrl) {
        showToast(json.error || (lang === 'id' ? 'Gagal membuat pembayaran.' : 'Checkout failed.'));
      } else {
        await loadBilling();
        window.open(json.redirectUrl, '_blank', 'noopener,noreferrer');
        showToast(
          lang === 'id'
            ? 'Halaman Midtrans dibuka. Setelah bayar, klik Cek Status.'
            : 'Midtrans checkout opened. Click Verify after paying.'
        );
      }
    } catch {
      showToast(lang === 'id' ? 'Gagal terhubung ke server billing.' : 'Billing server error.');
    } finally {
      setBusyPlan(null);
    }
  };

  const handleVerify = async (orderId: string) => {
    setVerifyingId(orderId);
    try {
      const res = await fetch(`/api/billing/verify?orderId=${encodeURIComponent(orderId)}`);
      const json = await res.json();
      await loadBilling();
      if (json.status === 'paid') {
        showToast(lang === 'id' ? 'Pembayaran terverifikasi! Paket aktif.' : 'Payment verified! Plan upgraded.');
      } else if (json.status === 'failed') {
        showToast(lang === 'id' ? 'Transaksi gagal / kedaluwarsa.' : 'Transaction failed / expired.');
      } else {
        showToast(lang === 'id' ? 'Menunggu pembayaran dari Midtrans.' : 'Still pending payment.');
      }
    } finally {
      setVerifyingId(null);
    }
  };

  return (
    <div className="flex flex-col gap-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="text-2xl sm:text-3xl font-semibold tracking-tight">
            {lang === 'id' ? 'Billing & Langganan' : 'Billing & Subscription'}
          </h1>
          <p className="text-sm text-[var(--text-secondary)] mt-1">
            {lang === 'id'
              ? 'Kelola paket AMEX SEO dan pembayaran Midtrans (PT KASIO KARYA BANGSA).'
              : 'Manage your AMEX SEO plan and Midtrans payments (PT KASIO KARYA BANGSA).'}
          </p>
        </div>
        <div className="inline-flex items-center gap-2 px-4 py-2 rounded-full bg-[var(--accent-soft)] text-[var(--accent-text)] text-xs font-semibold uppercase">
          <ShieldCheck className="w-4 h-4" />
          {lang === 'id' ? 'Paket Aktif' : 'Active Plan'}: {activePlan}
        </div>
      </div>

      {/* Selected Plan Prompt (when arriving from Landing Page Pilih Pro / Pilih Agency) */}
      {selectedPlanParam && activePlan !== selectedPlanParam && (
        <div className="bento-card p-4 sm:p-5 bg-[var(--accent-soft)] border border-[#0071e3]/30 flex flex-wrap items-center justify-between gap-3">
          <div className="text-sm">
            <span className="font-semibold text-[var(--text-primary)]">
              {lang === 'id'
                ? `Lanjutkan checkout paket ${selectedPlanParam.toUpperCase()}?`
                : `Continue checkout for ${selectedPlanParam.toUpperCase()} plan?`}
            </span>
            <p className="text-xs text-[var(--text-secondary)] mt-0.5">
              {lang === 'id'
                ? 'Klik tombol di samping untuk membuka halaman pembayaran Midtrans Snap (QRIS, VA, E-Wallet).'
                : 'Click the button to open Midtrans Snap checkout (QRIS, Virtual Account, E-Wallet).'}
            </p>
          </div>
          <div className="flex items-center gap-2">
            <button
              type="button"
              disabled={busyPlan === selectedPlanParam}
              onClick={() => {
                const target = selectedPlanParam;
                setSelectedPlanParam(null);
                handleCheckout(target);
              }}
              className="px-5 py-2 rounded-full text-xs font-medium bg-[#0071e3] hover:bg-[#0077ed] text-white inline-flex items-center gap-1.5 shadow-sm transition disabled:opacity-60"
            >
              <CreditCard className="w-3.5 h-3.5" />
              {lang === 'id' ? 'Bayar Sekarang via Midtrans' : 'Pay Now via Midtrans'}
            </button>
          </div>
        </div>
      )}

      {/* Pricing Cards */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-5 items-stretch">
        {PLANS.map((plan) => {
          const isCurrent = activePlan === plan.id;
          return (
            <div
              key={plan.id}
              className={`bento-card p-6 flex flex-col justify-between gap-5 ${
                plan.highlighted ? 'ring-2 ring-[#0071e3] bg-[var(--surface-elevated)]' : ''
              }`}
            >
              <div className="flex flex-col gap-3">
                <div className="flex items-center justify-between">
                  <h2 className="text-lg font-semibold tracking-tight">{plan.name}</h2>
                  {isCurrent && (
                    <span className="px-2.5 py-0.5 rounded-full text-[10px] font-semibold bg-emerald-500/15 text-emerald-600 dark:text-emerald-400">
                      {lang === 'id' ? 'Aktif' : 'Current'}
                    </span>
                  )}
                </div>
                <div className="flex items-baseline gap-1">
                  <span className="text-3xl font-semibold tabular-nums">
                    {lang === 'id' ? plan.priceLabelId : plan.priceLabelEn}
                  </span>
                  <span className="text-xs text-[var(--text-tertiary)]">
                    / {lang === 'id' ? 'bulan' : 'month'}
                  </span>
                </div>
                <p className="text-xs text-[var(--text-secondary)]">
                  {lang === 'id' ? plan.descId : plan.descEn}
                </p>
                <ul className="flex flex-col gap-2 text-xs pt-2 border-t border-[var(--border-hairline)]">
                  {(lang === 'id' ? plan.featuresId : plan.featuresEn).map((feat) => (
                    <li key={feat} className="flex items-start gap-2">
                      <CheckCircle2 className="w-3.5 h-3.5 text-emerald-500 shrink-0 mt-0.5" />
                      <span>{feat}</span>
                    </li>
                  ))}
                </ul>
              </div>

              {plan.id === 'free' ? (
                <button
                  type="button"
                  disabled
                  className="w-full py-2.5 rounded-full text-xs font-medium bg-[var(--surface-subtle)] text-[var(--text-tertiary)]"
                >
                  {isCurrent
                    ? lang === 'id'
                      ? 'Paket Saat Ini'
                      : 'Current Plan'
                    : lang === 'id'
                    ? 'Paket Dasar'
                    : 'Free Tier'}
                </button>
              ) : (
                <button
                  type="button"
                  disabled={busyPlan === plan.id}
                  onClick={() => handleCheckout(plan.id)}
                  className="w-full py-2.5 rounded-full text-xs font-medium bg-[#0071e3] hover:bg-[#0077ed] text-white inline-flex items-center justify-center gap-1.5 shadow-sm transition disabled:opacity-60"
                >
                  <CreditCard className="w-3.5 h-3.5" />
                  {busyPlan === plan.id
                    ? lang === 'id'
                      ? 'Membuka Midtrans...'
                      : 'Opening Midtrans...'
                    : isCurrent
                    ? lang === 'id'
                      ? `Perpanjang ${plan.name}`
                      : `Renew ${plan.name}`
                    : lang === 'id'
                    ? `Pilih ${plan.name}`
                    : `Upgrade to ${plan.name}`}
                </button>
              )}
            </div>
          );
        })}
      </div>

      {/* API Credit Top-Up Card (Pay-as-you-go) */}
      <div className="bento-card p-5 sm:p-6 flex flex-wrap items-center justify-between gap-4 border border-[#0071e3]/20">
        <div>
          <div className="text-[11px] font-semibold uppercase tracking-wider text-[#0071e3]">
            Pay-as-you-go Public API
          </div>
          <h2 className="text-base sm:text-lg font-semibold tracking-tight mt-0.5">
            {lang === 'id' ? 'Top-Up 5.000 Kredit API — Rp50.000' : 'Top-Up 5,000 API Credits — Rp50,000'}
          </h2>
          <p className="text-xs text-[var(--text-secondary)] mt-1">
            {lang === 'id'
              ? `Saldo kredit Anda: ${apiCredits.toLocaleString('id-ID')} kredit. Tanpa masa kedaluwarsa (Keywords/Analytics/Cluster: 1 kredit, GEO Check: 3 kredit).`
              : `Your credit balance: ${apiCredits.toLocaleString('en-US')} credits. Never expires (Keywords/Analytics/Cluster: 1 credit, GEO Check: 3 credits).`}
          </p>
        </div>
        <button
          type="button"
          disabled={busyPlan === 'credits5k'}
          onClick={() => handleCheckout('credits5k')}
          className="px-5 py-2.5 rounded-full text-xs font-medium bg-[#0071e3] hover:bg-[#0077ed] text-white inline-flex items-center gap-1.5 shadow-sm transition disabled:opacity-60 whitespace-nowrap"
        >
          <CreditCard className="w-3.5 h-3.5" />
          {busyPlan === 'credits5k'
            ? lang === 'id'
              ? 'Membuka Midtrans...'
              : 'Opening Midtrans...'
            : lang === 'id'
            ? 'Top-Up Rp50.000'
            : 'Top-Up Rp50,000'}
        </button>
      </div>

      {/* Transaction History */}
      <div className="bento-card p-5 sm:p-6">
        <div className="flex items-center justify-between mb-4">
          <h2 className="text-base font-semibold tracking-tight">
            {lang === 'id' ? 'Riwayat Transaksi' : 'Transaction History'}
          </h2>
          <button
            type="button"
            onClick={loadBilling}
            className="text-xs font-medium text-[var(--accent-text)] inline-flex items-center gap-1 hover:underline"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} />
            Refresh
          </button>
        </div>

        <div className="table-wrapper">
          <table className="text-sm">
            <thead>
              <tr className="text-left text-[11px] uppercase tracking-wider text-[var(--text-tertiary)] border-b border-[var(--border-hairline)]">
                <th className="py-2.5 pr-4 font-medium">Order ID</th>
                <th className="py-2.5 px-3 font-medium">Plan</th>
                <th className="py-2.5 px-3 font-medium text-right">Amount</th>
                <th className="py-2.5 px-3 font-medium">Status</th>
                <th className="py-2.5 px-3 font-medium">Date</th>
                <th className="py-2.5 pl-3 font-medium text-right">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[var(--border-hairline)]">
              {txs.map((t) => (
                <tr key={t.orderId}>
                  <td className="py-3 pr-4 font-mono text-xs">{t.orderId}</td>
                  <td className="py-3 px-3 uppercase text-xs font-semibold">{t.plan}</td>
                  <td className="py-3 px-3 text-right tabular-nums text-xs font-medium">
                    {fmtIdr(t.amount)}
                  </td>
                  <td className="py-3 px-3">
                    <span
                      className={`px-2 py-0.5 rounded-full text-[10px] font-semibold uppercase ${
                        t.status === 'paid'
                          ? 'bg-emerald-500/12 text-emerald-600 dark:text-emerald-400'
                          : t.status === 'failed'
                          ? 'bg-rose-500/12 text-rose-500'
                          : 'bg-amber-500/12 text-amber-600 dark:text-amber-400'
                      }`}
                    >
                      {t.status}
                    </span>
                  </td>
                  <td className="py-3 px-3 text-xs text-[var(--text-tertiary)] tabular-nums">
                    {fmtDate(t.createdAt)}
                  </td>
                  <td className="py-3 pl-3 text-right">
                    <div className="inline-flex items-center gap-2">
                      {t.status === 'pending' && t.redirectUrl && (
                        <a
                          href={t.redirectUrl}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="text-xs text-[var(--accent-text)] inline-flex items-center gap-1 hover:underline"
                        >
                          Bayar
                          <ExternalLink className="w-3 h-3" />
                        </a>
                      )}
                      {t.status !== 'paid' && (
                        <button
                          type="button"
                          disabled={verifyingId === t.orderId}
                          onClick={() => handleVerify(t.orderId)}
                          className="px-2.5 py-1 rounded-full text-[11px] font-medium bg-[var(--surface-subtle)] hover:bg-[var(--surface-hover)] transition"
                        >
                          {verifyingId === t.orderId ? '...' : 'Cek Status'}
                        </button>
                      )}
                    </div>
                  </td>
                </tr>
              ))}
              {txs.length === 0 && (
                <tr>
                  <td colSpan={6} className="py-8 text-center text-sm text-[var(--text-tertiary)]">
                    {lang === 'id' ? 'Belum ada transaksi.' : 'No transactions yet.'}
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>
      {/* CS Contact Card */}
      <div className="bento-card p-5 sm:p-6 flex flex-wrap items-center justify-between gap-4">
        <div className="flex items-start gap-3">
          <div className="w-10 h-10 rounded-2xl bg-[var(--accent-soft)] text-[var(--accent-text)] flex items-center justify-center shrink-0">
            <Mail className="w-4 h-4" />
          </div>
          <div>
            <h2 className="text-sm font-semibold">
              {lang === 'id' ? 'Butuh Bantuan Pembayaran atau Upgrade?' : 'Need Help with Billing or Upgrades?'}
            </h2>
            <p className="text-xs text-[var(--text-secondary)] mt-0.5">
              {lang === 'id'
                ? 'Tim Customer Support PT KASIO KARYA BANGSA siap membantu melalui email resmi kami.'
                : 'Our PT KASIO KARYA BANGSA support team is ready to assist via our official email.'}
            </p>
          </div>
        </div>
        <a
          href={`mailto:${SUPPORT_EMAIL}?subject=${encodeURIComponent('Bantuan Billing AMEX SEO')}`}
          className="px-5 py-2 rounded-full text-xs font-medium bg-[var(--surface-subtle)] hover:bg-[var(--surface-hover)] border border-[var(--border-hairline)] inline-flex items-center gap-1.5 transition"
        >
          <Mail className="w-3.5 h-3.5" />
          {SUPPORT_EMAIL}
        </a>
      </div>
    </div>
  );
}

export default function BillingPage() {
  return (
    <AppShell>
      <BillingContent />
    </AppShell>
  );
}
