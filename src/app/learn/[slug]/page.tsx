import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { ArrowLeft, ArrowRight, BookOpen, Clock } from 'lucide-react';
import { LEARN_CHAPTERS, getLearnChapter } from '@/lib/learn';

const SITE_URL = 'https://amexseo.my.id';

export function generateStaticParams() {
  return LEARN_CHAPTERS.filter((c) => c.status === 'published').map((c) => ({ slug: c.slug }));
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}): Promise<Metadata> {
  const { slug } = await params;
  const ch = getLearnChapter(slug);
  if (!ch || ch.status !== 'published') return {};
  return {
    title: `Bab ${ch.number}: ${ch.title} | AMEX SEO Learn`,
    description: ch.summary,
    alternates: { canonical: `${SITE_URL}/learn/${ch.slug}` },
  };
}

export default async function LearnChapterPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const ch = getLearnChapter(slug);
  if (!ch || ch.status !== 'published') notFound();

  const url = `${SITE_URL}/learn/${ch.slug}`;
  const jsonLd = {
    '@context': 'https://schema.org',
    '@graph': [
      {
        '@type': 'LearningResource',
        name: `Bab ${ch.number}: ${ch.title}`,
        description: ch.summary,
        inLanguage: 'id-ID',
        url,
        provider: {
          '@type': 'Organization',
          name: 'PT KASIO KARYA BANGSA',
          url: SITE_URL,
        },
      },
      {
        '@type': 'BreadcrumbList',
        itemListElement: [
          { '@type': 'ListItem', position: 1, name: 'Beranda', item: SITE_URL },
          { '@type': 'ListItem', position: 2, name: 'Learn', item: `${SITE_URL}/learn` },
          { '@type': 'ListItem', position: 3, name: `Bab ${ch.number}: ${ch.title}`, item: url },
        ],
      },
    ],
  };

  return (
    <div className="min-h-screen flex flex-col">
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }}
      />
      <header className="sticky top-0 z-40 glass-panel border-b border-[var(--border-hairline)]">
        <div className="max-w-[1160px] mx-auto h-16 px-4 sm:px-6 flex items-center justify-between gap-4">
          <div className="flex items-center gap-5">
            <Link href="/" className="flex items-center gap-2.5">
              <img src="/logo.jpg" alt="AMEX SEO" className="w-8 h-8 rounded-xl object-cover shadow-sm" />
              <span className="text-[15px] font-semibold tracking-tight">AMEX SEO</span>
            </Link>
            <Link
              href="/learn"
              className="text-xs font-medium text-[var(--text-secondary)] hover:text-[var(--text-primary)] inline-flex items-center gap-1"
            >
              <ArrowLeft className="w-3.5 h-3.5" />
              Semua Bab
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

      <main className="max-w-[1160px] mx-auto px-4 sm:px-6 py-12 w-full grid grid-cols-1 lg:grid-cols-12 gap-10 items-start">
        {/* Sidebar Chapters */}
        <aside className="hidden lg:block lg:col-span-3 sticky top-24">
          <div className="text-xs font-semibold uppercase tracking-wider text-[var(--text-tertiary)] pb-3 mb-3 border-b border-[var(--border-hairline)] inline-flex items-center gap-1.5">
            <BookOpen className="w-3.5 h-3.5" />
            Kurikulum SEO & GEO
          </div>
          <div className="flex flex-col gap-2">
            {LEARN_CHAPTERS.map((item) => {
              const active = item.slug === ch.slug;
              const live = item.status === 'published';
              return live ? (
                <Link
                  key={item.slug}
                  href={`/learn/${item.slug}`}
                  className={`text-xs leading-snug p-2.5 rounded-xl transition ${
                    active
                      ? 'bg-[var(--accent-soft)] text-[#0071e3] font-semibold'
                      : 'text-[var(--text-secondary)] hover:bg-[var(--surface-subtle)]'
                  }`}
                >
                  Bab {item.number}: {item.title}
                </Link>
              ) : (
                <div
                  key={item.slug}
                  className="text-xs leading-snug p-2.5 text-[var(--text-tertiary)] opacity-65"
                >
                  Bab {item.number}: {item.title}
                </div>
              );
            })}
          </div>
        </aside>

        {/* Chapter Content */}
        <article className="lg:col-span-9 max-w-[760px] flex flex-col gap-8">
          <div>
            <div className="flex items-center gap-2.5 text-xs mb-3">
              <span className="px-2.5 py-0.5 rounded-full bg-[#0071e3]/12 text-[#0071e3] font-semibold">
                Bab {ch.number} dari {LEARN_CHAPTERS.length}
              </span>
              <span className="text-[var(--text-tertiary)] inline-flex items-center gap-1">
                <Clock className="w-3.5 h-3.5" />
                {ch.readTimeMinutes} menit baca
              </span>
            </div>
            <h1 className="text-3xl sm:text-5xl font-semibold tracking-[-0.03em] leading-[1.12]">
              {ch.title}
            </h1>
            <p className="text-base text-[var(--text-secondary)] mt-4 leading-relaxed">
              {ch.summary}
            </p>
          </div>

          {ch.tldr && (
            <div className="bento-card p-5 sm:p-6 bg-[var(--accent-soft)] border border-[#0071e3]/20">
              <div className="text-xs font-bold uppercase tracking-wider text-[#0071e3] mb-1.5">
                Inti Bab {ch.number} (TL;DR)
              </div>
              <p className="text-sm sm:text-[15px] text-[var(--text-primary)] leading-relaxed">
                {ch.tldr}
              </p>
            </div>
          )}

          {ch.sections?.map((sec) => (
            <section key={sec.id} id={sec.id} className="flex flex-col gap-3.5">
              <h2 className="text-2xl font-semibold tracking-tight">{sec.heading}</h2>
              {sec.paragraphs.map((p, idx) => (
                <p
                  key={idx}
                  className="text-[15px] sm:text-base text-[var(--text-secondary)] leading-[1.78]"
                >
                  {p}
                </p>
              ))}
              {sec.bullets && (
                <ul className="flex flex-col gap-2 pl-5 list-disc text-[15px] text-[var(--text-primary)] leading-relaxed">
                  {sec.bullets.map((b) => (
                    <li key={b}>{b}</li>
                  ))}
                </ul>
              )}
              {sec.callout && (
                <div className="p-5 rounded-2xl bg-[var(--surface-subtle)] border-l-4 border-[#0071e3]">
                  <div className="text-sm font-semibold">{sec.callout.title}</div>
                  <p className="text-sm text-[var(--text-secondary)] mt-1 leading-relaxed">
                    {sec.callout.body}
                  </p>
                </div>
              )}
            </section>
          ))}

          {ch.practiceCta && (
            <div className="rounded-[28px] bg-[#1d1d1f] text-white p-8 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 shadow-xl">
              <div>
                <h2 className="text-xl font-semibold tracking-tight">Waktunya Praktik!</h2>
                <p className="text-xs sm:text-sm text-white/70 mt-1">
                  Cek skor SEO dan kecepatan website Anda secara langsung.
                </p>
              </div>
              <Link
                href={ch.practiceCta.href}
                className="px-6 py-3 rounded-full bg-[#0071e3] hover:bg-[#0077ed] text-white text-sm font-medium inline-flex items-center gap-2 transition whitespace-nowrap"
              >
                {ch.practiceCta.label}
                <ArrowRight className="w-4 h-4" />
              </Link>
            </div>
          )}
        </article>
      </main>
    </div>
  );
}
