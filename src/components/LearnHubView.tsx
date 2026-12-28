'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { ArrowRight, BookOpen, Clock, Lock, Search } from 'lucide-react';
import { LEARN_CHAPTERS, SEO_GLOSSARY } from '@/lib/learn';

export function LearnHubView() {
  const [query, setQuery] = useState('');
  const [category, setCategory] = useState<'Semua' | 'Dasar' | 'Teknis' | 'Metrik' | 'AI & GEO'>('Semua');

  const filteredGlossary = SEO_GLOSSARY.filter((item) => {
    if (category !== 'Semua' && item.category !== category) return false;
    if (!query.trim()) return true;
    const q = query.toLowerCase();
    return item.term.toLowerCase().includes(q) || item.definition.toLowerCase().includes(q);
  });

  return (
    <div className="min-h-screen flex flex-col">
      <header className="sticky top-0 z-40 glass-panel border-b border-[var(--border-hairline)]">
        <div className="max-w-[1160px] mx-auto h-16 px-4 sm:px-6 flex items-center justify-between gap-4">
          <Link href="/" className="flex items-center gap-2.5">
            <img src="/logo.jpg" alt="AMEX SEO" className="w-8 h-8 rounded-xl object-cover shadow-sm" />
            <span className="text-[15px] font-semibold tracking-tight">AMEX SEO</span>
          </Link>
          <div className="flex items-center gap-4 text-xs font-medium text-[var(--text-secondary)]">
            <Link href="/blog" className="hover:text-[var(--text-primary)] transition">
              Blog
            </Link>
            <Link href="/" className="hover:text-[var(--text-primary)] transition">
              Beranda
            </Link>
            <Link
              href="/login"
              className="px-4 py-1.5 rounded-full text-[13px] font-medium bg-[#0071e3] hover:bg-[#0077ed] text-white shadow-sm transition whitespace-nowrap"
            >
              Mulai Gratis
            </Link>
          </div>
        </div>
      </header>

      <main className="max-w-[1120px] mx-auto px-4 sm:px-6 py-14 sm:py-20 w-full flex flex-col gap-16">
        {/* Hero */}
        <section className="max-w-[700px]">
          <span className="inline-flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-[#0071e3]">
            <BookOpen className="w-3.5 h-3.5" />
            AMEX SEO Learning Center
          </span>
          <h1 className="text-4xl sm:text-5xl font-semibold tracking-[-0.03em] leading-[1.1] mt-2">
            Belajar SEO & GEO dari nol sampai mahir.
          </h1>
          <p className="text-sm sm:text-base text-[var(--text-secondary)] mt-4 leading-relaxed">
            Panduan terstruktur berbahasa Indonesia untuk pemilik bisnis, kreator, dan developer — menggabungkan dasar SEO klasik dengan optimasi AI Search modern.
          </p>
        </section>

        {/* Curriculum Grid */}
        <section className="flex flex-col gap-6">
          <div className="flex items-end justify-between gap-4">
            <h2 className="text-2xl font-semibold tracking-tight">Kurikulum 6 Bab</h2>
            <span className="text-xs text-[var(--text-tertiary)]">
              Rilis bertahap • Bab 1 aktif
            </span>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
            {LEARN_CHAPTERS.map((ch) => {
              const isLive = ch.status === 'published';
              const content = (
                <div
                  className={`bento-card p-6 h-full flex flex-col justify-between gap-4 ${
                    isLive ? 'hover:ring-2 hover:ring-[#0071e3]/40 transition' : 'opacity-75'
                  }`}
                >
                  <div className="flex flex-col gap-2.5">
                    <div className="flex items-center justify-between text-xs">
                      <span
                        className={`px-2.5 py-0.5 rounded-full font-semibold ${
                          isLive
                            ? 'bg-[#0071e3]/12 text-[#0071e3]'
                            : 'bg-[var(--surface-subtle)] text-[var(--text-tertiary)]'
                        }`}
                      >
                        Bab {ch.number}
                      </span>
                      {isLive ? (
                        <span className="text-[var(--text-tertiary)] inline-flex items-center gap-1">
                          <Clock className="w-3 h-3" />
                          {ch.readTimeMinutes} mnt
                        </span>
                      ) : (
                        <span className="text-[var(--text-tertiary)] inline-flex items-center gap-1 text-[11px]">
                          <Lock className="w-3 h-3" />
                          Segera Hadir
                        </span>
                      )}
                    </div>
                    <h3 className="text-base font-semibold tracking-tight leading-snug">
                      {ch.title}
                    </h3>
                    <p className="text-xs text-[var(--text-secondary)] leading-relaxed">
                      {ch.summary}
                    </p>
                  </div>
                  {isLive ? (
                    <span className="text-xs font-semibold text-[#0071e3] inline-flex items-center gap-1">
                      Baca Bab {ch.number}
                      <ArrowRight className="w-3.5 h-3.5" />
                    </span>
                  ) : (
                    <span className="text-[11px] text-[var(--text-tertiary)]">
                      Dalam penyusunan
                    </span>
                  )}
                </div>
              );

              return isLive ? (
                <Link key={ch.slug} href={`/learn/${ch.slug}`}>
                  {content}
                </Link>
              ) : (
                <div key={ch.slug}>{content}</div>
              );
            })}
          </div>
        </section>

        {/* Interactive Glossary */}
        <section id="glosarium" className="flex flex-col gap-6 pt-6 border-t border-[var(--border-hairline)]">
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
            <div>
              <h2 className="text-2xl font-semibold tracking-tight">Glosarium SEO & GEO</h2>
              <p className="text-sm text-[var(--text-secondary)] mt-1">
                Definisi singkat istilah penting yang paling sering ditemui di SEO & AI Search.
              </p>
            </div>
            <div className="relative w-full sm:w-[260px]">
              <Search className="w-4 h-4 text-[var(--text-tertiary)] absolute left-3.5 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Cari istilah (mis. LCP, GEO)..."
                className="w-full pl-10 pr-4 py-2 rounded-full bg-[var(--surface-elevated)] border border-[var(--border-hairline)] text-xs focus:outline-none focus:ring-2 focus:ring-[#0071e3]"
              />
            </div>
          </div>

          <div className="flex flex-wrap gap-2">
            {(['Semua', 'Dasar', 'Teknis', 'Metrik', 'AI & GEO'] as const).map((cat) => (
              <button
                key={cat}
                type="button"
                onClick={() => setCategory(cat)}
                className={`px-3.5 py-1.5 rounded-full text-xs font-medium transition ${
                  category === cat
                    ? 'bg-[#0071e3] text-white'
                    : 'bg-[var(--surface-subtle)] text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
                }`}
              >
                {cat}
              </button>
            ))}
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {filteredGlossary.map((item) => (
              <div key={item.term} className="bento-card p-5 flex flex-col gap-1.5">
                <div className="flex items-center justify-between gap-2">
                  <h3 className="text-sm font-semibold">{item.term}</h3>
                  <span className="px-2 py-0.5 rounded-full text-[10px] font-semibold bg-[var(--surface-subtle)] text-[var(--text-tertiary)]">
                    {item.category}
                  </span>
                </div>
                <p className="text-xs text-[var(--text-secondary)] leading-relaxed">
                  {item.definition}
                </p>
              </div>
            ))}
          </div>
        </section>
      </main>
    </div>
  );
}
