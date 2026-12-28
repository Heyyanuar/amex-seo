import type { Metadata } from 'next';
import { Geist, Geist_Mono } from 'next/font/google';
import { AppProvider } from '@/components/AppProvider';
import './globals.css';

const geistSans = Geist({
  variable: '--font-geist-sans',
  subsets: ['latin'],
});

const geistMono = Geist_Mono({
  variable: '--font-geist-mono',
  subsets: ['latin'],
});

const SITE_URL = 'https://amexseo.my.id';

export const metadata: Metadata = {
  metadataBase: new URL(SITE_URL),
  title: 'AMEX SEO — Platform SEO & AI Search Intelligence Terbaik di Indonesia & Asia',
  description:
    'Platform SEO & GEO modern untuk Indonesia dan Asia. Cek keyword Google, pertanyaan pengguna, Live Site Audit dengan Google PageSpeed Insights, Web Analytics cookie-free, dan Rank Tracker dalam satu dashboard bento.',
  keywords: [
    'AMEX SEO',
    'tools SEO terbaik Indonesia',
    'keyword explorer Indonesia',
    'site audit gratis',
    'GEO generative engine optimization',
    'AI search visibility',
    'SEO platform Asia',
    'rank tracker Indonesia',
    'web analytics cookie-free',
    'API SEO Indonesia',
    'GEO visibility API',
    'YouTube SEO API Indonesia',
    'keyword suggest API',
  ],
  alternates: {
    canonical: SITE_URL,
  },
  icons: {
    icon: [
      { url: '/logo.jpg?v=2', type: 'image/jpeg' },
    ],
    shortcut: '/logo.jpg?v=2',
    apple: '/logo.jpg?v=2',
  },
  openGraph: {
    title: 'AMEX SEO — SEO & AI Search Intelligence Suite untuk Indonesia & Asia',
    description:
      'Riset keyword, audit SEO real-time dengan Google PageSpeed Insights, analytics cookie-free, dan visibilitas AI Search (ChatGPT, Perplexity, Gemini, AI Overviews).',
    url: SITE_URL,
    siteName: 'AMEX SEO',
    locale: 'id_ID',
    type: 'website',
  },
  twitter: {
    card: 'summary_large_image',
    title: 'AMEX SEO — Platform SEO & GEO Indonesia & Asia',
    description:
      'Cek keyword Google, audit kecepatan PageSpeed asli, dan pantau AI Search Visibility dalam satu dashboard modern.',
  },
  robots: {
    index: true,
    follow: true,
  },
};

const jsonLd = {
  '@context': 'https://schema.org',
  '@graph': [
    {
      '@type': 'Organization',
      name: 'AMEX SEO',
      url: SITE_URL,
      description:
        'Platform SEO dan GEO (Generative Engine Optimization) modern yang dirancang untuk bisnis, kreator, dan agensi di Indonesia serta Asia.',
      areaServed: ['Indonesia', 'Singapore', 'Malaysia', 'Thailand', 'Philippines', 'Vietnam', 'Asia'],
    },
    {
      '@type': 'SoftwareApplication',
      name: 'AMEX SEO',
      applicationCategory: 'BusinessApplication',
      operatingSystem: 'Web',
      url: SITE_URL,
      offers: {
        '@type': 'Offer',
        price: '0',
        priceCurrency: 'IDR',
      },
      featureList: [
        'Keyword Explorer & Google Questions',
        'Live Site Audit with Google PageSpeed Insights',
        'Cookie-Free Web Analytics with AI Referral Tracking',
        'SEO Rank Tracker Desktop & Mobile',
        'Keyword Clustering & Search Intent API',
        'Public SEO, GEO, Social Referral & YouTube API v1',
      ],
    },
    {
      '@type': 'WebAPI',
      name: 'AMEX SEO Public API v1',
      url: `${SITE_URL}/#public-api`,
      documentation: `${SITE_URL}/#public-api`,
      provider: {
        '@type': 'Organization',
        name: 'PT KASIO KARYA BANGSA',
        url: SITE_URL,
      },
      description:
        'REST API SEO & GEO untuk Indonesia dan Asia: Keyword & Google Suggest API, AI Search / GEO Visibility Checker, Cookie-Free Analytics + Social Referrals (Threads, Instagram, TikTok, YouTube, Facebook), dan YouTube SEO API dengan sistem kredit Pay-as-you-go.',
      offers: {
        '@type': 'Offer',
        name: 'Pay-as-you-go 5.000 API Credits',
        price: '50000',
        priceCurrency: 'IDR',
        availability: 'https://schema.org/InStock',
        url: `${SITE_URL}/billing`,
      },
    },
    {
      '@type': 'FAQPage',
      mainEntity: [
        {
          '@type': 'Question',
          name: 'Apa itu AMEX SEO?',
          acceptedAnswer: {
            '@type': 'Answer',
            text: 'AMEX SEO adalah platform SEO dan GEO (Generative Engine Optimization) all-in-one untuk Indonesia dan Asia yang menggabungkan Keyword Explorer, Live Site Audit dengan Google PageSpeed Insights asli, Web Analytics cookie-free, dan Rank Tracker dalam satu dashboard bento.',
          },
        },
        {
          '@type': 'Question',
          name: 'Apakah AMEX SEO cocok untuk bisnis di Indonesia dan Asia?',
          acceptedAnswer: {
            '@type': 'Answer',
            text: 'Ya. AMEX SEO berjalan di edge network Cloudflare APAC dengan latensi rendah, mendukung riset keyword untuk negara-negara Asia dan global, serta antarmuka dwibahasa Indonesia & Inggris.',
          },
        },
        {
          '@type': 'Question',
          name: 'Apa keunggulan AMEX SEO dibanding tools SEO lain?',
          acceptedAnswer: {
            '@type': 'Answer',
            text: 'AMEX SEO fokus pada pengalaman bersih bergaya Apple, pelacakan AI Search Visibility (ChatGPT, Perplexity, Gemini, AI Overviews), Live Site Audit dengan Google PageSpeed Insights real-time, serta Public API yang ramah developer.',
          },
        },
        {
          '@type': 'Question',
          name: 'Bagaimana cara memakai & berapa harga Public API AMEX SEO?',
          acceptedAnswer: {
            '@type': 'Answer',
            text: 'AMEX SEO menyediakan Public API v1 dengan skema kredit Pay-as-you-go Rp50.000 untuk 5.000 kredit tanpa masa kedaluwarsa (bayar via QRIS/VA Midtrans). Endpoint mencakup /api/v1/keywords (1 kredit), /api/v1/analytics dengan social referrals Threads/IG/TikTok/YouTube/Facebook (1 kredit), /api/v1/youtube-seo (2 kredit), dan /api/v1/geo-check (3 kredit).',
          },
        },
      ],
    },
  ],
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html
      lang="id"
      className={`${geistSans.variable} ${geistMono.variable} h-full antialiased`}
      suppressHydrationWarning
    >
      <head>
        <meta name="color-scheme" content="light" />
        <script
          dangerouslySetInnerHTML={{
            __html: `try{var s=localStorage.getItem("color-scheme");document.querySelector('meta[name="color-scheme"]').content=s==="dark"?"dark":"light";}catch(e){}`,
          }}
        />
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }}
        />
        <script async src="https://amexseo.my.id/analytics.js" data-site="amexseo.my.id" />
      </head>
      <body className="min-h-full apple-mesh-bg">
        <AppProvider>{children}</AppProvider>
      </body>
    </html>
  );
}
