'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import { ArrowLeft, ArrowRight, Clock, Sparkles } from 'lucide-react';
import type { BlogPost } from '@/lib/blog';
import { BlogChart } from './BlogChart';

export function BlogArticleView({ post }: { post: BlogPost }) {
  const [activeId, setActiveId] = useState(post.sections[0]?.id || '');
  const [progress, setProgress] = useState(0);

  useEffect(() => {
    const onScroll = () => {
      const doc = document.documentElement;
      const total = doc.scrollHeight - window.innerHeight;
      setProgress(total > 0 ? Math.min(100, Math.max(0, (window.scrollY / total) * 100)) : 0);

      let current = post.sections[0]?.id || '';
      for (const sec of post.sections) {
        const el = document.getElementById(sec.id);
        if (el) {
          const rect = el.getBoundingClientRect();
          if (rect.top <= 160) current = sec.id;
        }
      }
      setActiveId(current);
    };

    window.addEventListener('scroll', onScroll, { passive: true });
    onScroll();
    return () => window.removeEventListener('scroll', onScroll);
  }, [post.sections]);

  return (
    <div className="min-h-screen flex flex-col">
      {/* Reading Progress Bar */}
      <div className="fixed top-0 left-0 right-0 h-[3px] z-50 bg-transparent">
        <div
          className="h-full bg-gradient-to-r from-[#0071e3] via-[#5e5ce6] to-[#af52de] transition-[width] duration-100"
          style={{ width: `${progress}%` }}
        />
      </div>

      {/* Slim Header */}
      <header className="sticky top-0 z-40 glass-panel border-b border-[var(--border-hairline)]">
        <div className="max-w-[1160px] mx-auto h-16 px-4 sm:px-6 flex items-center justify-between gap-4">
          <div className="flex items-center gap-5">
            <Link href="/" className="flex items-center gap-2.5">
              <img src="/logo.jpg" alt="AMEX SEO" className="w-8 h-8 rounded-xl object-cover shadow-sm" />
              <span className="text-[15px] font-semibold tracking-tight">AMEX SEO</span>
            </Link>
            <Link
              href="/blog"
              className="text-xs font-medium text-[var(--text-secondary)] hover:text-[var(--text-primary)] inline-flex items-center gap-1 transition"
            >
              <ArrowLeft className="w-3.5 h-3.5" />
              Blog
            </Link>
          </div>
          <Link
            href="/login"
            className="px-4 py-1.5 rounded-full text-[13px] font-medium bg-[#0071e3] hover:bg-[#0077ed] text-white shadow-sm transition whitespace-nowrap"
          >
            Mulai Gratis
          </Link>
        </div>
      </header>

      {/* Main 2-Column Ahrefs-Style Layout */}
      <main className="max-w-[1160px] mx-auto px-4 sm:px-6 py-10 sm:py-14 w-full">
        {/* Hero Article Header */}
        <div className="max-w-[820px] mb-8">
          <div className="flex flex-wrap items-center gap-2.5 text-xs mb-4">
            <span className="px-2.5 py-0.5 rounded-full bg-[var(--accent-soft)] text-[var(--accent-text)] font-semibold">
              {post.category}
            </span>
            <span className="text-[var(--text-tertiary)] inline-flex items-center gap-1">
              <Clock className="w-3.5 h-3.5" />
              {post.readTimeMinutes} menit baca
            </span>
            <span className="text-[var(--text-tertiary)]">•</span>
            <span className="text-[var(--text-tertiary)]">
              {new Date(post.publishedAt).toLocaleDateString('id-ID', {
                day: 'numeric',
                month: 'long',
                year: 'numeric',
              })}
            </span>
          </div>
          <h1 className="text-3xl sm:text-5xl font-semibold tracking-[-0.03em] leading-[1.12]">
            {post.title}
          </h1>
          <p className="text-base sm:text-lg text-[var(--text-secondary)] mt-4 leading-relaxed">
            {post.description}
          </p>
          <div className="mt-5 text-xs text-[var(--text-secondary)]">
            <span className="font-semibold text-[var(--text-primary)]">{post.author}</span>
            <span className="mx-2 opacity-40">•</span>
            <span>{post.authorRole}</span>
          </div>
        </div>

        {/* Cover Image */}
        <div className="rounded-[28px] overflow-hidden border border-[var(--border-hairline)] shadow-lg mb-12 bg-[#f5f5f7]">
          <img
            src={post.coverImage}
            alt={post.coverAlt}
            className="w-full h-auto aspect-[16/9] object-cover"
          />
        </div>

        {/* Content Grid: Sticky TOC Left + Article Right */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 items-start">
          {/* Sticky Table of Contents */}
          <aside className="hidden lg:block lg:col-span-3 sticky top-24">
            <div className="text-xs font-semibold uppercase tracking-wider text-[var(--text-tertiary)] pb-3 mb-3 border-b border-[var(--border-hairline)]">
              Daftar Isi
            </div>
            <nav aria-label="Table of contents" className="flex flex-col gap-2.5">
              {post.sections.map((sec) => {
                const active = activeId === sec.id;
                return (
                  <a
                    key={sec.id}
                    href={`#${sec.id}`}
                    className={`text-[13px] leading-snug transition pl-3 border-l-2 ${
                      active
                        ? 'border-[#0071e3] text-[#0071e3] font-semibold'
                        : 'border-transparent text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
                    }`}
                  >
                    {sec.heading}
                  </a>
                );
              })}
            </nav>

            <div className="mt-8 p-4 rounded-2xl bg-[var(--accent-soft)] border border-[#0071e3]/15">
              <div className="text-xs font-semibold text-[var(--text-primary)] flex items-center gap-1.5">
                <Sparkles className="w-3.5 h-3.5 text-[#0071e3]" />
                Coba Gratis
              </div>
              <p className="text-[11px] text-[var(--text-secondary)] mt-1 leading-relaxed">
                Audit kecepatan & skor SEO website Anda langsung tanpa kartu kredit.
              </p>
              <Link
                href="/#free-tools"
                className="mt-3 inline-flex items-center gap-1 text-[11px] font-semibold text-[#0071e3] hover:underline"
              >
                Buka Live Site Audit
                <ArrowRight className="w-3 h-3" />
              </Link>
            </div>
          </aside>

          {/* Article Body */}
          <article className="lg:col-span-9 max-w-[760px] flex flex-col gap-10">
            {/* TL;DR Box (GEO-Friendly Direct Answer) */}
            <div className="bento-card p-5 sm:p-6 bg-[var(--accent-soft)] border border-[#0071e3]/20">
              <div className="text-xs font-bold uppercase tracking-wider text-[#0071e3] mb-1.5">
                Ringkasan Cepat (TL;DR)
              </div>
              <p className="text-sm sm:text-[15px] text-[var(--text-primary)] leading-relaxed">
                {post.tldr}
              </p>
            </div>

            {post.sections.map((sec) => (
              <section key={sec.id} id={sec.id} className="scroll-mt-24 flex flex-col gap-4">
                <h2 className="text-2xl sm:text-3xl font-semibold tracking-tight leading-tight">
                  {sec.heading}
                </h2>
                {sec.paragraphs.map((p, idx) => (
                  <p
                    key={idx}
                    className="text-[15px] sm:text-base text-[var(--text-secondary)] leading-[1.78]"
                  >
                    {p}
                  </p>
                ))}
                {sec.bullets && (
                  <ul className="flex flex-col gap-2.5 my-1 pl-5 list-disc text-[15px] text-[var(--text-primary)] leading-relaxed">
                    {sec.bullets.map((b) => (
                      <li key={b}>{b}</li>
                    ))}
                  </ul>
                )}
                {sec.chart && <BlogChart {...sec.chart} />}
                {sec.callout && (
                  <div className="p-5 rounded-2xl bg-[var(--surface-subtle)] border-l-4 border-[#0071e3]">
                    <div className="text-sm font-semibold text-[var(--text-primary)]">
                      {sec.callout.title}
                    </div>
                    <p className="text-sm text-[var(--text-secondary)] mt-1 leading-relaxed">
                      {sec.callout.body}
                    </p>
                  </div>
                )}
                {sec.linkCta && (
                  <Link
                    href={sec.linkCta.href}
                    className="inline-flex items-center gap-1.5 text-sm font-semibold text-[#0071e3] hover:underline w-fit mt-1"
                  >
                    {sec.linkCta.label}
                    <ArrowRight className="w-4 h-4" />
                  </Link>
                )}
              </section>
            ))}

            {/* FAQ Section */}
            <section id="faq" className="pt-8 border-t border-[var(--border-hairline)] flex flex-col gap-4">
              <h2 className="text-2xl font-semibold tracking-tight">Pertanyaan yang Sering Diajukan</h2>
              <div className="flex flex-col gap-3">
                {post.faqs.map((faq) => (
                  <div key={faq.q} className="bento-card p-5">
                    <h3 className="text-sm sm:text-base font-semibold">{faq.q}</h3>
                    <p className="text-xs sm:text-sm text-[var(--text-secondary)] mt-1.5 leading-relaxed">
                      {faq.a}
                    </p>
                  </div>
                ))}
              </div>
            </section>

            {/* Bottom Conversion CTA */}
            <div className="rounded-[28px] bg-[#1d1d1f] text-white p-8 sm:p-10 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-5 shadow-xl">
              <div>
                <h2 className="text-xl sm:text-2xl font-semibold tracking-tight">
                  Siap cek kesiapan SEO & AI Search website Anda?
                </h2>
                <p className="text-xs sm:text-sm text-white/70 mt-1">
                  Coba Keyword Explorer, Live Site Audit, dan GEO Check API di AMEX SEO sekarang.
                </p>
              </div>
              <Link
                href="/login"
                className="px-6 py-3 rounded-full bg-[#0071e3] hover:bg-[#0077ed] text-white text-sm font-medium inline-flex items-center gap-2 transition whitespace-nowrap"
              >
                Mulai Gratis
                <ArrowRight className="w-4 h-4" />
              </Link>
            </div>
          </article>
        </div>
      </main>
    </div>
  );
}
