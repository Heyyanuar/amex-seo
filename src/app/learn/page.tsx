import type { Metadata } from 'next';
import { LearnHubView } from '@/components/LearnHubView';
import { SEO_GLOSSARY } from '@/lib/learn';

const SITE_URL = 'https://amexseo.my.id';

export const metadata: Metadata = {
  title: 'Belajar SEO & GEO dari Nol — Panduan & Glosarium | AMEX SEO Learn',
  description:
    'Pusat belajar SEO dan GEO (Generative Engine Optimization) berbahasa Indonesia. Dilengkapi kurikulum 6 bab terstruktur dan glosarium istilah SEO & AI Search.',
  alternates: { canonical: `${SITE_URL}/learn` },
};

export default function LearnPage() {
  const jsonLd = {
    '@context': 'https://schema.org',
    '@type': 'DefinedTermSet',
    name: 'Glosarium SEO & GEO AMEX SEO',
    url: `${SITE_URL}/learn#glosarium`,
    hasDefinedTerm: SEO_GLOSSARY.map((item) => ({
      '@type': 'DefinedTerm',
      name: item.term,
      description: item.definition,
    })),
  };

  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }}
      />
      <LearnHubView />
    </>
  );
}
