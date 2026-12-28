import type { Metadata } from 'next';
import Link from 'next/link';
import { ArrowRight, Clock } from 'lucide-react';
import { BLOG_POSTS } from '@/lib/blog';

export const metadata: Metadata = {
  title: 'Blog SEO & GEO Indonesia — Panduan Riset Keyword & AI Search | AMEX SEO',
  description:
    'Kumpulan panduan, cerita nyata, dan riset data seputar SEO, GEO (Generative Engine Optimization), AI Search Visibility, dan analitik website modern untuk Indonesia & Asia.',
  alternates: {
    canonical: 'https://amexseo.my.id/blog',
  },
};

export default function BlogIndexPage() {
  return (
    <div className="min-h-screen flex flex-col">
      <header className="sticky top-0 z-40 glass-panel border-b border-[var(--border-hairline)]">
        <div className="max-w-[1160px] mx-auto h-16 px-4 sm:px-6 flex items-center justify-between gap-4">
          <Link href="/" className="flex items-center gap-2.5">
            <img src="/logo.jpg" alt="AMEX SEO" className="w-8 h-8 rounded-xl object-cover shadow-sm" />
            <span className="text-[15px] font-semibold tracking-tight">AMEX SEO</span>
          </Link>
          <div className="flex items-center gap-3">
            <Link href="/" className="text-xs font-medium text-[var(--text-secondary)] hover:text-[var(--text-primary)]">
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

      <main className="max-w-[1120px] mx-auto px-4 sm:px-6 py-14 sm:py-20 w-full flex-1">
        <div className="max-w-[680px] mb-12">
          <span className="text-xs font-semibold uppercase tracking-wider text-[#0071e3]">
            AMEX SEO Blog & Research
          </span>
          <h1 className="text-4xl sm:text-5xl font-semibold tracking-[-0.03em] leading-[1.1] mt-2">
            Cerita, panduan & data SEO modern.
          </h1>
          <p className="text-sm sm:text-base text-[var(--text-secondary)] mt-4 leading-relaxed">
            Pembahasan jujur dan praktis seputar SEO, GEO (AI Search Visibility), riset keyword lintas negara Asia, serta strategi trafik organik yang benar-benar bekerja.
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {BLOG_POSTS.map((post) => (
            <Link
              key={post.slug}
              href={`/blog/${post.slug}`}
              className="bento-card overflow-hidden flex flex-col group"
            >
              <div className="aspect-[16/9] bg-[#f5f5f7] overflow-hidden border-b border-[var(--border-hairline)]">
                <img
                  src={post.coverImage}
                  alt={post.coverAlt}
                  className="w-full h-full object-cover group-hover:scale-[1.03] transition duration-500"
                />
              </div>
              <div className="p-5 sm:p-6 flex flex-col flex-1 justify-between gap-4">
                <div>
                  <div className="flex items-center justify-between text-[11px] mb-2.5">
                    <span className="px-2.5 py-0.5 rounded-full bg-[var(--accent-soft)] text-[var(--accent-text)] font-semibold">
                      {post.category}
                    </span>
                    <span className="text-[var(--text-tertiary)] inline-flex items-center gap-1">
                      <Clock className="w-3 h-3" />
                      {post.readTimeMinutes} mnt
                    </span>
                  </div>
                  <h2 className="text-lg font-semibold tracking-tight leading-snug group-hover:text-[#0071e3] transition">
                    {post.title}
                  </h2>
                  <p className="text-xs text-[var(--text-secondary)] mt-2 leading-relaxed line-clamp-3">
                    {post.description}
                  </p>
                </div>
                <span className="text-xs font-semibold text-[#0071e3] inline-flex items-center gap-1">
                  Baca Artikel
                  <ArrowRight className="w-3.5 h-3.5 group-hover:translate-x-0.5 transition" />
                </span>
              </div>
            </Link>
          ))}
        </div>
      </main>
    </div>
  );
}
