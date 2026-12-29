'use client';

import React, { useState } from 'react';
import { PenLine, Sparkles, CheckCircle2, AlertCircle, Copy, Check } from 'lucide-react';
import { AppShell } from '@/components/AppShell';
import { useApp } from '@/components/AppProvider';

function ContentOptimizerContent() {
  const { lang, showToast } = useApp();
  const [keyword, setKeyword] = useState('');
  const [title, setTitle] = useState('');
  const [metaDesc, setMetaDesc] = useState('');
  const [body, setBody] = useState('');
  const [copied, setCopied] = useState(false);

  const kwLower = keyword.trim().toLowerCase();
  const words = body.trim() ? body.trim().split(/\s+/).length : 0;
  const readMins = Math.max(1, Math.round(words / 200));

  const titleOk = title.length >= 40 && title.length <= 60;
  const metaOk = metaDesc.length >= 120 && metaDesc.length <= 155;
  const kwInTitle = kwLower ? title.toLowerCase().includes(kwLower) : false;
  const kwInIntro = kwLower ? body.slice(0, 320).toLowerCase().includes(kwLower) : false;
  const hasQuestionHeading = /(^|\n)#+\s*.*\?|\b(apa itu|cara|bagaimana|mengapa|kenapa|berapa)\b.*\?/i.test(body);
  const hasTldr = /(tl;dr|ringkasan cepat|intisari|kesimpulan singkat)/i.test(body);
  const hasList = /(^|\n)\s*([-*]|\d+\.)\s+/m.test(body);
  const goodLength = words >= 300;

  const checks = [
    {
      label: lang === 'id' ? 'Title Tag 40–60 karakter' : 'Title Tag 40–60 chars',
      ok: titleOk,
      hint: `${title.length} karakter`,
    },
    {
      label: lang === 'id' ? 'Meta Description 120–155 karakter' : 'Meta Description 120–155 chars',
      ok: metaOk,
      hint: `${metaDesc.length} karakter`,
    },
    {
      label: lang === 'id' ? 'Keyword ada di Title' : 'Target keyword in Title',
      ok: kwInTitle,
      hint: kwLower ? (kwInTitle ? 'Ya' : 'Belum') : 'Isi keyword dulu',
    },
    {
      label: lang === 'id' ? 'Keyword di paragraf pembuka' : 'Keyword in opening paragraph',
      ok: kwInIntro,
      hint: kwLower ? (kwInIntro ? 'Ya' : 'Belum') : 'Isi keyword dulu',
    },
    {
      label: lang === 'id' ? 'Subjudul pertanyaan (AEO)' : 'Question heading (AEO)',
      ok: hasQuestionHeading,
      hint: hasQuestionHeading ? 'Bagus' : 'Tambahkan "## Apa itu ...?"',
    },
    {
      label: lang === 'id' ? 'Ringkasan TL;DR (GEO)' : 'TL;DR summary (GEO)',
      ok: hasTldr,
      hint: hasTldr ? 'Siap dikutip AI' : 'Tambahkan kotak TL;DR',
    },
    {
      label: lang === 'id' ? 'Daftar bullet / bernomor' : 'Bullet or numbered list',
      ok: hasList,
      hint: hasList ? 'Terdeteksi' : 'Mudah dipindai pembaca',
    },
    {
      label: lang === 'id' ? 'Panjang konten ≥ 300 kata' : 'Content length ≥ 300 words',
      ok: goodLength,
      hint: `${words} kata (~${readMins} mnt baca)`,
    },
  ];

  const passed = checks.filter((c) => c.ok).length;
  const score = Math.round((passed / checks.length) * 100);
  const scoreColor =
    score >= 75 ? 'text-emerald-600 dark:text-emerald-400' : score >= 45 ? 'text-amber-500' : 'text-rose-500';

  const handleGenerateBrief = () => {
    const topic = keyword.trim() || (lang === 'id' ? 'topik utama Anda' : 'your main topic');
    setTitle(`Panduan Lengkap ${topic}: Strategi Praktis & Tips Terbaru`.slice(0, 60));
    setMetaDesc(
      `Pelajari cara mengoptimalkan ${topic} secara praktis dengan langkah terstruktur, contoh nyata, dan tips siap pakai agar hasil maksimal.`
    );
    setBody(`Ringkasan Cepat (TL;DR):
${topic} adalah topik penting yang perlu dipahami secara terstruktur agar memberikan hasil optimal bagi bisnis atau audiens Anda.

## Apa itu ${topic}?
Jelaskan definisi ${topic} secara ringkas dalam 2 kalimat padat agar mudah dipahami pembaca dan dikutip Google/AI.

## Kenapa ${topic} penting saat ini?
- Poin manfaat pertama yang paling relevan.
- Poin manfaat kedua beserta contoh singkat.
- Poin manfaat ketiga yang terukur.

## Bagaimana cara menerapkan ${topic} langkah demi langkah?
1. Mulai dari persiapan dasar yang paling ringan.
2. Terapkan optimasi inti secara bertahap.
3. Pantau hasil dan perbarui konten secara rutin.

## Pertanyaan yang Sering Diajukan (FAQ)
### Apakah ${topic} cocok untuk pemula?
Ya, dengan mengikuti langkah terstruktur di atas, pemula dapat langsung mempraktikkannya.`);
    showToast(lang === 'id' ? 'Kerangka artikel SEO/AEO/GEO dibuat!' : 'SEO/AEO/GEO brief generated!');
  };

  const handleCopyAll = async () => {
    try {
      await navigator.clipboard.writeText(`Title: ${title}\nMeta Description: ${metaDesc}\n\n${body}`);
      setCopied(true);
      showToast(lang === 'id' ? 'Draf disalin!' : 'Draft copied!');
      setTimeout(() => setCopied(false), 1800);
    } catch {}
  };

  return (
    <div className="flex flex-col gap-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="text-2xl sm:text-3xl font-semibold tracking-tight flex items-center gap-2">
            <PenLine className="w-6 h-6 text-[#0071e3]" />
            Content Optimizer
          </h1>
          <p className="text-sm text-[var(--text-secondary)] mt-1">
            {lang === 'id'
              ? 'Skor real-time SEO, AEO & GEO saat Anda menulis — plus generator kerangka artikel otomatis.'
              : 'Real-time SEO, AEO & GEO scoring as you write — plus one-click outline builder.'}
          </p>
        </div>
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={handleGenerateBrief}
            className="px-4 py-2 rounded-full text-xs font-medium bg-[#0071e3] hover:bg-[#0077ed] text-white inline-flex items-center gap-1.5 shadow-sm transition"
          >
            <Sparkles className="w-3.5 h-3.5" />
            {lang === 'id' ? 'Buat Kerangka Otomatis' : 'Generate Brief'}
          </button>
          <button
            type="button"
            onClick={handleCopyAll}
            className="px-4 py-2 rounded-full text-xs font-medium bg-[var(--surface-card)] border border-[var(--border-hairline)] hover:bg-[var(--surface-subtle)] inline-flex items-center gap-1.5 transition"
          >
            {copied ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
            {lang === 'id' ? 'Salin Draf' : 'Copy Draft'}
          </button>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
        {/* Editor Column */}
        <div className="lg:col-span-8 bento-card p-5 sm:p-6 flex flex-col gap-4">
          <div>
            <label className="block text-xs font-medium text-[var(--text-secondary)] mb-1">
              {lang === 'id' ? 'Target Keyword Utama' : 'Target Primary Keyword'}
            </label>
            <input
              type="text"
              value={keyword}
              onChange={(e) => setKeyword(e.target.value)}
              placeholder={lang === 'id' ? 'Contoh: cara optimasi seo website' : 'e.g. technical seo checklist'}
              className="w-full px-4 py-2.5 rounded-xl bg-[var(--surface-subtle)] border border-[var(--border-hairline)] text-sm focus:outline-none focus:ring-2 focus:ring-[#0071e3]"
            />
          </div>

          <div>
            <div className="flex justify-between text-xs mb-1">
              <label className="font-medium text-[var(--text-secondary)]">Title Tag</label>
              <span className="tabular-nums text-[var(--text-tertiary)]">{title.length}/60</span>
            </div>
            <input
              type="text"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder={lang === 'id' ? 'Judul artikel menarik (40–60 karakter)...' : 'Compelling article title (40–60 chars)...'}
              className="w-full px-4 py-2.5 rounded-xl bg-[var(--surface-subtle)] border border-[var(--border-hairline)] text-sm focus:outline-none focus:ring-2 focus:ring-[#0071e3]"
            />
          </div>

          <div>
            <div className="flex justify-between text-xs mb-1">
              <label className="font-medium text-[var(--text-secondary)]">Meta Description</label>
              <span className="tabular-nums text-[var(--text-tertiary)]">{metaDesc.length}/155</span>
            </div>
            <textarea
              rows={2}
              value={metaDesc}
              onChange={(e) => setMetaDesc(e.target.value)}
              placeholder={lang === 'id' ? 'Ringkasan halaman 120–155 karakter dengan manfaat jelas...' : 'Page summary (120–155 chars) with clear value...'}
              className="w-full px-4 py-2.5 rounded-xl bg-[var(--surface-subtle)] border border-[var(--border-hairline)] text-sm focus:outline-none focus:ring-2 focus:ring-[#0071e3]"
            />
          </div>

          <div>
            <div className="flex justify-between text-xs mb-1">
              <label className="font-medium text-[var(--text-secondary)]">
                {lang === 'id' ? 'Isi Artikel / Draf Konten' : 'Article Content / Draft'}
              </label>
              <span className="tabular-nums text-[var(--text-tertiary)]">
                {words} {lang === 'id' ? 'kata' : 'words'} • ~{readMins} mnt
              </span>
            </div>
            <textarea
              rows={14}
              value={body}
              onChange={(e) => setBody(e.target.value)}
              placeholder={
                lang === 'id'
                  ? 'Tempel draf artikel Anda di sini, atau klik "Buat Kerangka Otomatis" di kanan atas...'
                  : 'Paste your article draft here, or click "Generate Brief" above...'
              }
              className="w-full px-4 py-3 rounded-xl bg-[var(--surface-subtle)] border border-[var(--border-hairline)] text-sm font-sans leading-relaxed focus:outline-none focus:ring-2 focus:ring-[#0071e3]"
            />
          </div>
        </div>

        {/* Live Score Sidebar */}
        <div className="lg:col-span-4 bento-card p-5 sm:p-6 flex flex-col gap-4 lg:sticky lg:top-24">
          <div className="flex items-center justify-between pb-4 border-b border-[var(--border-hairline)]">
            <div>
              <div className="text-xs font-medium text-[var(--text-secondary)]">
                {lang === 'id' ? 'Skor SEO + AEO + GEO' : 'SEO + AEO + GEO Score'}
              </div>
              <div className={`text-4xl font-semibold tabular-nums mt-0.5 ${scoreColor}`}>
                {score}
                <span className="text-base font-normal text-[var(--text-tertiary)]">/100</span>
              </div>
            </div>
            <span className="text-xs font-semibold px-2.5 py-1 rounded-full bg-[var(--surface-subtle)]">
              {passed}/{checks.length}
            </span>
          </div>

          <div className="flex flex-col gap-2.5">
            {checks.map((c) => (
              <div key={c.label} className="flex items-start gap-2.5 text-xs">
                {c.ok ? (
                  <CheckCircle2 className="w-4 h-4 text-emerald-500 shrink-0 mt-0.5" />
                ) : (
                  <AlertCircle className="w-4 h-4 text-amber-500 shrink-0 mt-0.5" />
                )}
                <div className="min-w-0">
                  <div className="font-medium text-[var(--text-primary)]">{c.label}</div>
                  <div className="text-[11px] text-[var(--text-tertiary)]">{c.hint}</div>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}

export default function ContentOptimizerPage() {
  return (
    <AppShell>
      <ContentOptimizerContent />
    </AppShell>
  );
}
