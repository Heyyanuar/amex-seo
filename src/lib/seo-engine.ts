import type {
  AnalyticsTimeseriesPoint,
  CompetitorEntry,
  FrequencyRating,
  KeywordCluster,
  KeywordItem,
  KeywordResearchResponse,
  KeywordTrendPoint,
  Language,
  Project,
  QuestionItem,
  RankEntry,
  RankTrackerResponse,
  SearchIntent,
  SiteAuditResponse,
  SiteIssue,
  TimeRange,
  WebAnalyticsResponse,
} from './types';

function hashString(str: string): number {
  let h = 2166136261;
  for (let i = 0; i < str.length; i++) {
    h ^= str.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return Math.abs(h);
}

function seededRand(seed: number): () => number {
  let s = seed % 2147483647;
  if (s <= 0) s += 2147483646;
  return () => {
    s = (s * 16807) % 2147483647;
    return (s - 1) / 2147483646;
  };
}

function getRating(volume: number): FrequencyRating {
  if (volume >= 4000) return 'very_frequent';
  if (volume >= 1000) return 'frequent';
  return 'rare';
}

function getTimeLabels(range: TimeRange): { labels: string[]; multiplier: number } {
  switch (range) {
    case '7d':
      return {
        labels: ['Sen', 'Sel', 'Rab', 'Kam', 'Jum', 'Sab', 'Min'],
        multiplier: 0.25,
      };
    case '30d':
      return {
        labels: ['M1', 'M2', 'M3', 'M4', 'M5', 'M6', 'M7', 'M8'],
        multiplier: 1,
      };
    case '6m':
      return {
        labels: ['Jul', 'Agu', 'Sep', 'Okt', 'Nov', 'Des'],
        multiplier: 5.4,
      };
    case '12m':
      return {
        labels: ['Jan', 'Feb', 'Mar', 'Apr', 'Mei', 'Jun', 'Jul', 'Agu', 'Sep', 'Okt', 'Nov', 'Des'],
        multiplier: 10.8,
      };
  }
}

function buildTrend(base: number, range: TimeRange, seed: number): KeywordTrendPoint[] {
  const { labels } = getTimeLabels(range);
  const rand = seededRand(seed);
  return labels.map((label, idx) => {
    const wave = 0.8 + Math.sin(idx * 0.75 + rand() * 1.4) * 0.22 + (idx / labels.length) * 0.18;
    const perPoint = Math.max(20, Math.round((base / Math.max(labels.length, 4)) * 3.5 * wave));
    return { label, volume: perPoint };
  });
}

// ---------- Stateful in-memory backend store ----------

const globalStore = globalThis as unknown as {
  __amexSeoProjects?: Project[];
  __amexSeoTracked?: Record<string, RankEntry[]>;
  __amexSeoIssues?: Record<string, SiteIssue[]>;
  __amexSeoCrawled?: Record<string, { crawledUrls: number; lastCrawledAt: string }>;
};

if (!globalStore.__amexSeoProjects) {
  globalStore.__amexSeoProjects = [
    {
      id: 'proj-kasirku',
      name: 'KasirKu POS',
      domain: 'kasirku.id',
      country: 'Indonesia',
      industry: 'SaaS / POS',
      healthScore: 84,
      monthlyVisits: 48620,
      trackedKeywords: 10,
      shareOfVoice: 18.4,
      createdAt: '2026-09-12',
    },
    {
      id: 'proj-amex',
      name: 'AMEX Digital',
      domain: 'amexdigital.co.id',
      country: 'Indonesia',
      industry: 'Digital Agency',
      healthScore: 91,
      monthlyVisits: 27410,
      trackedKeywords: 6,
      shareOfVoice: 24.1,
      createdAt: '2026-10-03',
    },
  ];
}

function defaultTrackedForProject(projectId: string): RankEntry[] {
  if (projectId === 'proj-amex') {
    return [
      {
        id: 'rk-a1',
        keyword: 'jasa seo indonesia',
        targetUrl: '/layanan/seo',
        rankingUrl: '/layanan/seo',
        positionDesktop: 4,
        previousDesktop: 6,
        positionMobile: 5,
        previousMobile: 7,
        volume: 6600,
        trafficEst: 920,
        kd: 48,
        serpFeatures: ['AI Overviews', 'People Also Ask', 'Sitelinks'],
        hasAiOverview: true,
        ownsSnippet: false,
        cannibalized: false,
        intent: 'commercial',
      },
      {
        id: 'rk-a2',
        keyword: 'audit seo website',
        targetUrl: '/tools/site-audit',
        rankingUrl: '/tools/site-audit',
        positionDesktop: 2,
        previousDesktop: 3,
        positionMobile: 3,
        previousMobile: 4,
        volume: 2900,
        trafficEst: 610,
        kd: 34,
        serpFeatures: ['Featured Snippet', 'People Also Ask'],
        hasAiOverview: false,
        ownsSnippet: true,
        cannibalized: false,
        intent: 'commercial',
      },
      {
        id: 'rk-a3',
        keyword: 'optimasi core web vitals',
        targetUrl: '/blog/core-web-vitals',
        rankingUrl: '/blog/core-web-vitals',
        positionDesktop: 5,
        previousDesktop: 9,
        positionMobile: 6,
        previousMobile: 11,
        volume: 1900,
        trafficEst: 260,
        kd: 29,
        serpFeatures: ['AI Overviews', 'Video'],
        hasAiOverview: true,
        ownsSnippet: false,
        cannibalized: false,
        intent: 'informational',
      },
      {
        id: 'rk-a4',
        keyword: 'konsultan seo jakarta',
        targetUrl: '/layanan/seo-jakarta',
        rankingUrl: '/layanan/seo',
        positionDesktop: 8,
        previousDesktop: 7,
        positionMobile: 10,
        previousMobile: 8,
        volume: 1600,
        trafficEst: 145,
        kd: 41,
        serpFeatures: ['Local Pack', 'Reviews'],
        hasAiOverview: false,
        ownsSnippet: false,
        cannibalized: true,
        cannibalizedUrls: ['/layanan/seo-jakarta', '/layanan/seo'],
        intent: 'transactional',
      },
      {
        id: 'rk-a5',
        keyword: 'cara riset keyword google',
        targetUrl: '/blog/riset-keyword',
        rankingUrl: '/blog/riset-keyword',
        positionDesktop: 1,
        previousDesktop: 2,
        positionMobile: 1,
        previousMobile: 2,
        volume: 4400,
        trafficEst: 1320,
        kd: 26,
        serpFeatures: ['Featured Snippet', 'People Also Ask', 'AI Overviews'],
        hasAiOverview: true,
        ownsSnippet: true,
        cannibalized: false,
        intent: 'informational',
      },
      {
        id: 'rk-a6',
        keyword: 'agency digital marketing b2b',
        targetUrl: '/layanan/b2b-growth',
        rankingUrl: '/layanan/b2b-growth',
        positionDesktop: 12,
        previousDesktop: 15,
        positionMobile: 14,
        previousMobile: 17,
        volume: 1100,
        trafficEst: 65,
        kd: 44,
        serpFeatures: ['People Also Ask'],
        hasAiOverview: false,
        ownsSnippet: false,
        cannibalized: false,
        intent: 'commercial',
      },
    ];
  }

  return [
    {
      id: 'rk-1',
      keyword: 'aplikasi kasir',
      targetUrl: '/aplikasi-kasir',
      rankingUrl: '/aplikasi-kasir',
      positionDesktop: 3,
      previousDesktop: 5,
      positionMobile: 4,
      previousMobile: 6,
      volume: 27100,
      trafficEst: 4820,
      kd: 52,
      serpFeatures: ['AI Overviews', 'People Also Ask', 'Sitelinks', 'Reviews'],
      hasAiOverview: true,
      ownsSnippet: false,
      cannibalized: false,
      intent: 'commercial',
    },
    {
      id: 'rk-2',
      keyword: 'aplikasi kasir gratis',
      targetUrl: '/gratis',
      rankingUrl: '/gratis',
      positionDesktop: 2,
      previousDesktop: 4,
      positionMobile: 2,
      previousMobile: 3,
      volume: 14800,
      trafficEst: 3410,
      kd: 46,
      serpFeatures: ['Featured Snippet', 'AI Overviews', 'People Also Ask'],
      hasAiOverview: true,
      ownsSnippet: true,
      cannibalized: false,
      intent: 'transactional',
    },
    {
      id: 'rk-3',
      keyword: 'aplikasi kasir umkm',
      targetUrl: '/solusi/umkm',
      rankingUrl: '/solusi/umkm',
      positionDesktop: 4,
      previousDesktop: 4,
      positionMobile: 5,
      previousMobile: 7,
      volume: 8100,
      trafficEst: 1190,
      kd: 38,
      serpFeatures: ['People Also Ask', 'Reviews'],
      hasAiOverview: false,
      ownsSnippet: false,
      cannibalized: false,
      intent: 'commercial',
    },
    {
      id: 'rk-4',
      keyword: 'aplikasi kasir offline',
      targetUrl: '/fitur/offline',
      rankingUrl: '/blog/kasir-offline-terbaik',
      positionDesktop: 7,
      previousDesktop: 5,
      positionMobile: 8,
      previousMobile: 6,
      volume: 5400,
      trafficEst: 530,
      kd: 31,
      serpFeatures: ['People Also Ask', 'Video'],
      hasAiOverview: false,
      ownsSnippet: false,
      cannibalized: true,
      cannibalizedUrls: ['/fitur/offline', '/blog/kasir-offline-terbaik'],
      intent: 'commercial',
    },
    {
      id: 'rk-5',
      keyword: 'software kasir cafe',
      targetUrl: '/solusi/cafe-restoran',
      rankingUrl: '/solusi/cafe-restoran',
      positionDesktop: 1,
      previousDesktop: 2,
      positionMobile: 2,
      previousMobile: 2,
      volume: 3600,
      trafficEst: 1240,
      kd: 33,
      serpFeatures: ['Featured Snippet', 'Local Pack', 'Image Pack'],
      hasAiOverview: false,
      ownsSnippet: true,
      cannibalized: false,
      intent: 'commercial',
    },
    {
      id: 'rk-6',
      keyword: 'cara pakai aplikasi kasir',
      targetUrl: '/blog/panduan-kasir',
      rankingUrl: '/blog/panduan-kasir',
      positionDesktop: 3,
      previousDesktop: 7,
      positionMobile: 3,
      previousMobile: 8,
      volume: 2400,
      trafficEst: 490,
      kd: 21,
      serpFeatures: ['Video', 'People Also Ask', 'AI Overviews'],
      hasAiOverview: true,
      ownsSnippet: false,
      cannibalized: false,
      intent: 'informational',
    },
    {
      id: 'rk-7',
      keyword: 'aplikasi kasir android',
      targetUrl: '/download/android',
      rankingUrl: '/download/android',
      positionDesktop: 6,
      previousDesktop: 9,
      positionMobile: 4,
      previousMobile: 6,
      volume: 9900,
      trafficEst: 1120,
      kd: 49,
      serpFeatures: ['AI Overviews', 'Reviews'],
      hasAiOverview: true,
      ownsSnippet: false,
      cannibalized: false,
      intent: 'transactional',
    },
    {
      id: 'rk-8',
      keyword: 'mesin kasir qris otomatis',
      targetUrl: '/fitur/qris',
      rankingUrl: '/fitur/qris',
      positionDesktop: 11,
      previousDesktop: 14,
      positionMobile: 12,
      previousMobile: 16,
      volume: 1900,
      trafficEst: 110,
      kd: 28,
      serpFeatures: ['Shopping', 'Image Pack'],
      hasAiOverview: false,
      ownsSnippet: false,
      cannibalized: false,
      intent: 'transactional',
    },
    {
      id: 'rk-9',
      keyword: 'rekomendasi pos indonesia',
      targetUrl: '/blog/rekomendasi-pos',
      rankingUrl: '/blog/rekomendasi-pos',
      positionDesktop: 14,
      previousDesktop: 18,
      positionMobile: 13,
      previousMobile: 15,
      volume: 1300,
      trafficEst: 72,
      kd: 36,
      serpFeatures: ['AI Overviews', 'People Also Ask'],
      hasAiOverview: true,
      ownsSnippet: false,
      cannibalized: false,
      intent: 'commercial',
    },
    {
      id: 'rk-10',
      keyword: 'aplikasi kasir excel gratis',
      targetUrl: '/template/excel',
      rankingUrl: '/gratis',
      positionDesktop: 19,
      previousDesktop: 16,
      positionMobile: 22,
      previousMobile: 19,
      volume: 2900,
      trafficEst: 58,
      kd: 25,
      serpFeatures: ['People Also Ask'],
      hasAiOverview: false,
      ownsSnippet: false,
      cannibalized: true,
      cannibalizedUrls: ['/template/excel', '/gratis'],
      intent: 'transactional',
    },
  ];
}

function defaultIssuesForProject(projectId: string): SiteIssue[] {
  const domain = projectId === 'proj-amex' ? 'amexdigital.co.id' : 'kasirku.id';
  return [
    {
      id: 'iss-1',
      titleId: 'Halaman 404 (Broken Internal Links)',
      titleEn: '404 Pages (Broken Internal Links)',
      category: 'crawl',
      severity: 'error',
      priority: 'high',
      affectedUrls: 14,
      sampleUrls: [`https://${domain}/promo-2025`, `https://${domain}/blog/pos-lama`, `https://${domain}/download/ios-beta`],
      summaryId: 'Terdapat 14 tautan internal yang mengarah ke halaman 404 sehingga menghambat crawler Google dan merusak pengalaman pengguna.',
      summaryEn: '14 internal links point to 404 pages, wasting crawl budget and hurting user experience.',
      solutionId: 'Buat redirect 301 ke halaman pengganti yang paling relevan atau perbarui href tautan internal di menu & artikel terkait.',
      solutionEn: 'Add 301 redirects to the closest relevant live page or update internal href links inside navigation and blog posts.',
      impactId: '+6% hingga +9% peningkatan Health Score & mencegah hilangnya link equity.',
      impactEn: '+6% to +9% Health Score lift while preserving internal link equity.',
      fixed: false,
    },
    {
      id: 'iss-2',
      titleId: 'Redirect Chain Lebih dari 2 Lompatan',
      titleEn: 'Redirect Chains Longer Than 2 Hops',
      category: 'crawl',
      severity: 'error',
      priority: 'high',
      affectedUrls: 8,
      sampleUrls: [`https://${domain}/harga -> /pricing -> /paket-langganan`, `https://${domain}/app -> /download -> /download/android`],
      summaryId: 'Rantai redirect berlapis memperlambat waktu muat halaman dan membuat crawler tidak mengindeks URL tujuan secara optimal.',
      summaryEn: 'Multi-hop redirect chains slow down page loads and reduce crawling efficiency.',
      solutionId: 'Arahkan URL awal langsung ke URL tujuan akhir dengan satu kali HTTP 301 redirect.',
      solutionEn: 'Point the initial URL directly to the final destination using a single HTTP 301 redirect.',
      impactId: 'Mempercepat TTFB & meningkatkan efisiensi indeksasi Googlebot.',
      impactEn: 'Improves TTFB and streamlines Googlebot indexation.',
      fixed: false,
    },
    {
      id: 'iss-3',
      titleId: 'Duplikat Tag Canonical & Konflik URL',
      titleEn: 'Missing or Conflicting Canonical Tags',
      category: 'onpage',
      severity: 'error',
      priority: 'high',
      affectedUrls: 11,
      sampleUrls: [`https://${domain}/fitur/offline?ref=ads`, `https://${domain}/aplikasi-kasir?utm_source=ig`],
      summaryId: 'Halaman dengan parameter UTM/referral tidak mengarah ke URL kanonik utama sehingga berpotensi memicu duplikat konten.',
      summaryEn: 'Parameterized URLs lack self-referencing canonicals pointing to the clean primary URL, risking duplicate content.',
      solutionId: 'Tambahkan `<link rel="canonical" href="https://domain/clean-path" />` pada layout utama agar semua parameter mengarah ke URL bersih.',
      solutionEn: 'Set a canonical tag pointing to the clean URL path on the base layout template.',
      impactId: 'Menghindari kanibalisasi keyword dan memusatkan sinyal peringkat.',
      impactEn: 'Prevents keyword cannibalization and consolidates ranking signals.',
      fixed: false,
    },
    {
      id: 'iss-4',
      titleId: 'Gambar Hero LCP Melebihi 2.5 Detik',
      titleEn: 'Hero Images Causing Slow LCP (> 2.5s)',
      category: 'performance',
      severity: 'warning',
      priority: 'high',
      affectedUrls: 19,
      sampleUrls: [`https://${domain}/`, `https://${domain}/solusi/cafe-restoran`, `https://${domain}/aplikasi-kasir`],
      summaryId: 'Gambar utama di bagian above-the-fold masih berformat PNG besar tanpa preload dan optimasi WebP/AVIF.',
      summaryEn: 'Above-the-fold hero images are served as large uncompressed PNGs without fetch priority.',
      solutionId: 'Gunakan komponen `next/image` dengan format WebP/AVIF, aktifkan `priority`, dan kompres ukuran aset di bawah 180 KB.',
      solutionEn: 'Switch to `next/image` with WebP/AVIF, set `priority`, and compress hero assets under 180 KB.',
      impactId: 'Menurunkan LCP dari ~2.9s ke ~1.6s dan meningkatkan konversi mobile.',
      impactEn: 'Brings LCP down from ~2.9s to ~1.6s and lifts mobile conversion.',
      fixed: false,
    },
    {
      id: 'iss-5',
      titleId: 'Meta Description Kosong atau Terlalu Pendek',
      titleEn: 'Missing or Short Meta Descriptions',
      category: 'onpage',
      severity: 'warning',
      priority: 'medium',
      affectedUrls: 27,
      sampleUrls: [`https://${domain}/blog/tips-stok-barang`, `https://${domain}/fitur/laporan-keuangan`],
      summaryId: '27 halaman belum memiliki meta description 120–155 karakter yang menarik klik di hasil pencarian Google.',
      summaryEn: '27 pages lack compelling 120–155 character meta descriptions for search snippets.',
      solutionId: 'Tulis meta description unik dengan keyword utama dan ajakan bertindak (CTA) jelas untuk setiap halaman landing & blog.',
      solutionEn: 'Add unique meta descriptions containing the target keyword and a clear CTA for each page.',
      impactId: 'Potensi kenaikan CTR organik sebesar 10%–18%.',
      impactEn: 'Potential 10%–18% organic CTR improvement.',
      fixed: false,
    },
    {
      id: 'iss-6',
      titleId: 'Schema Markup FAQPage Belum Terpasang',
      titleEn: 'Missing FAQPage Structured Data',
      category: 'schema',
      severity: 'warning',
      priority: 'medium',
      affectedUrls: 9,
      sampleUrls: [`https://${domain}/gratis`, `https://${domain}/solusi/umkm`],
      summaryId: 'Halaman yang berisi daftar pertanyaan belum menggunakan JSON-LD FAQPage untuk meningkatkan peluang tampil di AI Overviews & Rich Results.',
      summaryEn: 'Question-rich pages are missing JSON-LD FAQPage schema needed for rich results and AI Overviews.',
      solutionId: 'Tambahkan script `application/ld+json` bertipe `FAQPage` yang selaras dengan konten tanya-jawab di halaman.',
      solutionEn: 'Inject valid `FAQPage` JSON-LD matching the visible Q&A content on each landing page.',
      impactId: 'Meningkatkan visibilitas di Featured Snippet & jawaban AI Search.',
      impactEn: 'Boosts eligibility for Featured Snippets and AI Search citations.',
      fixed: false,
    },
    {
      id: 'iss-7',
      titleId: 'Atribut Alt Text Gambar Tidak Deskriptif',
      titleEn: 'Missing or Generic Image Alt Text',
      category: 'onpage',
      severity: 'notice',
      priority: 'low',
      affectedUrls: 31,
      sampleUrls: [`https://${domain}/blog/panduan-kasir`, `https://${domain}/fitur/qris`],
      summaryId: 'Beberapa ilustrasi menggunakan alt text generik seperti "image1.png" yang kurang membantu SEO gambar & aksesibilitas.',
      summaryEn: 'Several images use generic alt text such as "image1.png", hurting accessibility and image SEO.',
      solutionId: 'Ganti alt text dengan deskripsi ringkas yang menjelaskan isi gambar secara natural.',
      solutionEn: 'Replace generic filenames with concise, descriptive alt text.',
      impactId: 'Meningkatkan skor aksesibilitas & trafik dari Google Images.',
      impactEn: 'Improves accessibility compliance and Google Images traffic.',
      fixed: true,
    },
    {
      id: 'iss-8',
      titleId: 'Halaman Yatim (Orphan Pages) Minim Tautan Internal',
      titleEn: 'Orphan Pages With Low Internal Links',
      category: 'links',
      severity: 'notice',
      priority: 'low',
      affectedUrls: 6,
      sampleUrls: [`https://${domain}/template/excel`, `https://${domain}/blog/rekonsiliasi-harian`],
      summaryId: '6 halaman artikel bagus hanya menerima 0–1 tautan internal sehingga sulit ditemukan oleh pembaca dan crawler.',
      summaryEn: '6 valuable articles have only 0–1 internal links pointing to them.',
      solutionId: 'Tambahkan tautan kontekstual dari 2–3 artikel bertrafik tinggi ke halaman tersebut.',
      solutionEn: 'Add contextual links from 2–3 high-traffic pillar pages to each orphan article.',
      impactId: 'Memperkuat otoritas topik (topical authority) domain.',
      impactEn: 'Strengthens overall topical authority across the domain.',
      fixed: false,
    },
  ];
}

function ensureStore(projectId: string) {
  if (!globalStore.__amexSeoTracked) globalStore.__amexSeoTracked = {};
  if (!globalStore.__amexSeoIssues) globalStore.__amexSeoIssues = {};
  if (!globalStore.__amexSeoCrawled) globalStore.__amexSeoCrawled = {};

  if (!globalStore.__amexSeoTracked[projectId]) {
    globalStore.__amexSeoTracked[projectId] = defaultTrackedForProject(projectId);
  }
  if (!globalStore.__amexSeoIssues[projectId]) {
    globalStore.__amexSeoIssues[projectId] = defaultIssuesForProject(projectId);
  }
  if (!globalStore.__amexSeoCrawled[projectId]) {
    globalStore.__amexSeoCrawled[projectId] = {
      crawledUrls: projectId === 'proj-amex' ? 186 : 312,
      lastCrawledAt: new Date(Date.now() - 1000 * 60 * 38).toISOString(),
    };
  }
}

export function getProjects(): Project[] {
  const projects = globalStore.__amexSeoProjects!;
  return projects.map((p) => {
    ensureStore(p.id);
    const issues = globalStore.__amexSeoIssues![p.id];
    const crawled = globalStore.__amexSeoCrawled![p.id].crawledUrls;
    const unfixedErrorUrls = issues
      .filter((i) => i.severity === 'error' && !i.fixed)
      .reduce((acc, i) => acc + i.affectedUrls, 0);
    const healthScore = Math.max(42, Math.min(100, Math.round(((crawled - unfixedErrorUrls) / crawled) * 100)));
    return {
      ...p,
      healthScore,
      trackedKeywords: globalStore.__amexSeoTracked![p.id].length,
    };
  });
}

export function addProject(input: { name: string; domain: string; country?: string; industry?: string }): Project {
  const slug = input.domain.replace(/[^a-z0-9]/gi, '').toLowerCase() || `proj${Date.now()}`;
  const newProject: Project = {
    id: `proj-${slug}-${Math.floor(Math.random() * 900 + 100)}`,
    name: input.name.trim(),
    domain: input.domain.trim().replace(/^https?:\/\//, '').replace(/\/$/, ''),
    country: input.country || 'Indonesia',
    industry: input.industry || 'Web App',
    healthScore: 86,
    monthlyVisits: 12450,
    trackedKeywords: 10,
    shareOfVoice: 11.2,
    createdAt: new Date().toISOString().slice(0, 10),
  };
  globalStore.__amexSeoProjects!.push(newProject);
  ensureStore(newProject.id);
  return newProject;
}

// ---------- Keyword Research Engine ----------

export function generateKeywordResearch(
  rawQuery: string,
  range: TimeRange = '30d',
  lang: Language = 'id'
): KeywordResearchResponse {
  const query = (rawQuery || 'aplikasi kasir').trim().toLowerCase();
  const seed = hashString(`${query}:${range}:${lang}`);
  const rand = seededRand(seed);
  const { multiplier } = getTimeLabels(range);

  const isEn = lang === 'en' && !query.includes('aplikasi') && !query.includes('kasir') && !query.includes('jasa');

  const modifiers: {
    suffix: string;
    factor: number;
    intent: SearchIntent;
    cluster: string;
    matchType: 'exact' | 'phrase' | 'terms';
  }[] = isEn
    ? [
        { suffix: '', factor: 1.0, intent: 'commercial', cluster: 'Core', matchType: 'exact' },
        { suffix: 'free', factor: 0.72, intent: 'transactional', cluster: 'Free & Pricing', matchType: 'phrase' },
        { suffix: 'best', factor: 0.54, intent: 'commercial', cluster: 'Comparisons', matchType: 'phrase' },
        { suffix: 'for small business', factor: 0.42, intent: 'commercial', cluster: 'Use Case', matchType: 'phrase' },
        { suffix: 'online', factor: 0.36, intent: 'commercial', cluster: 'Platform', matchType: 'phrase' },
        { suffix: 'offline', factor: 0.25, intent: 'commercial', cluster: 'Platform', matchType: 'phrase' },
        { suffix: 'pricing', factor: 0.22, intent: 'transactional', cluster: 'Free & Pricing', matchType: 'phrase' },
        { suffix: 'reviews', factor: 0.19, intent: 'commercial', cluster: 'Comparisons', matchType: 'phrase' },
        { suffix: 'tutorial', factor: 0.16, intent: 'informational', cluster: 'Guides', matchType: 'phrase' },
        { suffix: 'download', factor: 0.31, intent: 'transactional', cluster: 'Platform', matchType: 'phrase' },
        { suffix: 'alternative', factor: 0.11, intent: 'commercial', cluster: 'Comparisons', matchType: 'terms' },
        { suffix: 'template excel', factor: 0.08, intent: 'transactional', cluster: 'Free & Pricing', matchType: 'terms' },
        { suffix: 'android app', factor: 0.29, intent: 'transactional', cluster: 'Platform', matchType: 'terms' },
        { suffix: 'cloud dashboard', factor: 0.05, intent: 'commercial', cluster: 'Platform', matchType: 'terms' },
      ]
    : [
        { suffix: '', factor: 1.0, intent: 'commercial', cluster: 'Utama', matchType: 'exact' },
        { suffix: 'gratis', factor: 0.68, intent: 'transactional', cluster: 'Gratis & Harga', matchType: 'phrase' },
        { suffix: 'terbaik', factor: 0.51, intent: 'commercial', cluster: 'Perbandingan', matchType: 'phrase' },
        { suffix: 'untuk umkm', factor: 0.38, intent: 'commercial', cluster: 'Segmen Bisnis', matchType: 'phrase' },
        { suffix: 'android', factor: 0.44, intent: 'transactional', cluster: 'Platform', matchType: 'phrase' },
        { suffix: 'offline', factor: 0.27, intent: 'commercial', cluster: 'Platform', matchType: 'phrase' },
        { suffix: 'berbasis web', factor: 0.18, intent: 'commercial', cluster: 'Platform', matchType: 'phrase' },
        { suffix: 'cafe dan restoran', factor: 0.21, intent: 'commercial', cluster: 'Segmen Bisnis', matchType: 'phrase' },
        { suffix: 'harga murah', factor: 0.14, intent: 'transactional', cluster: 'Gratis & Harga', matchType: 'phrase' },
        { suffix: 'tutorial lengkap', factor: 0.11, intent: 'informational', cluster: 'Panduan', matchType: 'terms' },
        { suffix: 'download pc', factor: 0.16, intent: 'transactional', cluster: 'Platform', matchType: 'terms' },
        { suffix: 'toko kelontong', factor: 0.23, intent: 'commercial', cluster: 'Segmen Bisnis', matchType: 'terms' },
        { suffix: 'dengan qris', factor: 0.09, intent: 'commercial', cluster: 'Fitur', matchType: 'terms' },
        { suffix: 'excel sederhana', factor: 0.06, intent: 'transactional', cluster: 'Gratis & Harga', matchType: 'terms' },
        { suffix: 'fitur stok barang', factor: 0.04, intent: 'informational', cluster: 'Fitur', matchType: 'terms' },
      ];

  const baseVolume = query === 'aplikasi kasir'
    ? 27100
    : Math.round((8500 + rand() * 24000));

  const featurePool = ['AI Overviews', 'People Also Ask', 'Featured Snippet', 'Video', 'Reviews', 'Local Pack', 'Sitelinks', 'Image Pack'];

  const keywords: KeywordItem[] = modifiers.map((m, idx) => {
    const keyword = m.suffix ? (idx === 10 && isEn ? `${query} ${m.suffix}` : `${query} ${m.suffix}`) : query;
    const rawMonthly = Math.max(180, Math.round(baseVolume * m.factor * (0.85 + rand() * 0.3)));
    const scaledVolume = Math.max(60, Math.round(rawMonthly * multiplier));
    const kd = Math.min(86, Math.max(12, Math.round(22 + m.factor * 38 + (rand() - 0.4) * 18)));
    const trafficPotential = Math.round(scaledVolume * (0.55 + rand() * 0.85));
    const trendDelta = Math.round((rand() * 34 - 8) * 10) / 10;
    const serpFeatures = featurePool.filter((_, fIdx) => rand() > (fIdx < 2 ? 0.25 : 0.62)).slice(0, 4);

    return {
      id: `kw-${idx}-${hashString(keyword)}`,
      keyword,
      volume: scaledVolume,
      trendDelta,
      kd,
      trafficPotential,
      cpc: Math.round((0.35 + rand() * 2.8) * 100) / 100,
      rating: getRating(rawMonthly),
      intent: m.intent,
      cluster: m.cluster,
      serpFeatures,
      matchType: m.matchType,
      trend: buildTrend(scaledVolume, range, seed + idx * 31),
    };
  });

  const questionTemplates = isEn
    ? [
        { q: `is there a free ${query}?`, factor: 0.34, intent: 'transactional' as SearchIntent, cluster: 'Free & Pricing' },
        { q: `which ${query} is best for small business?`, factor: 0.28, intent: 'commercial' as SearchIntent, cluster: 'Comparisons' },
        { q: `how to use ${query} step by step?`, factor: 0.22, intent: 'informational' as SearchIntent, cluster: 'Guides' },
        { q: `can ${query} work offline without internet?`, factor: 0.16, intent: 'informational' as SearchIntent, cluster: 'Platform' },
        { q: `how much does ${query} cost per month?`, factor: 0.13, intent: 'commercial' as SearchIntent, cluster: 'Free & Pricing' },
        { q: `what features should a good ${query} have?`, factor: 0.09, intent: 'informational' as SearchIntent, cluster: 'Guides' },
        { q: `is ${query} safe for financial data?`, factor: 0.05, intent: 'informational' as SearchIntent, cluster: 'Comparisons' },
        { q: `how to connect ${query} to a thermal printer?`, factor: 0.03, intent: 'informational' as SearchIntent, cluster: 'Guides' },
      ]
    : [
        { q: `${query} yang gratis apa saja?`, factor: 0.39, intent: 'transactional' as SearchIntent, cluster: 'Gratis & Harga' },
        { q: `${query} terbaik untuk umkm apa?`, factor: 0.31, intent: 'commercial' as SearchIntent, cluster: 'Perbandingan' },
        { q: `bagaimana cara menggunakan ${query}?`, factor: 0.24, intent: 'informational' as SearchIntent, cluster: 'Panduan' },
        { q: `apakah ${query} bisa offline tanpa internet?`, factor: 0.18, intent: 'informational' as SearchIntent, cluster: 'Platform' },
        { q: `berapa harga langganan ${query} per bulan?`, factor: 0.12, intent: 'commercial' as SearchIntent, cluster: 'Gratis & Harga' },
        { q: `apa beda ${query} gratis dan berbayar?`, factor: 0.08, intent: 'commercial' as SearchIntent, cluster: 'Perbandingan' },
        { q: `apakah ${query} aman untuk laporan keuangan?`, factor: 0.05, intent: 'informational' as SearchIntent, cluster: 'Fitur' },
        { q: `cara cetak struk di ${query} pakai printer bluetooth?`, factor: 0.03, intent: 'informational' as SearchIntent, cluster: 'Panduan' },
      ];

  const questions: QuestionItem[] = questionTemplates.map((qt, idx) => {
    const rawMonthly = Math.max(120, Math.round(baseVolume * qt.factor * (0.8 + rand() * 0.35)));
    const scaledVolume = Math.max(40, Math.round(rawMonthly * multiplier));
    return {
      id: `q-${idx}-${hashString(qt.q)}`,
      question: qt.q,
      volume: scaledVolume,
      kd: Math.min(68, Math.max(9, Math.round(16 + qt.factor * 42 + rand() * 14))),
      rating: getRating(rawMonthly),
      intent: qt.intent,
      cluster: qt.cluster,
      featuredSnippet: rand() > 0.45,
    };
  });

  const clusterMap = new Map<string, { totalVolume: number; kdSum: number; count: number; samples: string[] }>();
  keywords.forEach((kw) => {
    const entry = clusterMap.get(kw.cluster) || { totalVolume: 0, kdSum: 0, count: 0, samples: [] };
    entry.totalVolume += kw.volume;
    entry.kdSum += kw.kd;
    entry.count += 1;
    if (entry.samples.length < 3) entry.samples.push(kw.keyword);
    clusterMap.set(kw.cluster, entry);
  });

  const clusters: KeywordCluster[] = Array.from(clusterMap.entries())
    .map(([name, val]) => ({
      name,
      totalVolume: val.totalVolume,
      avgKd: Math.round(val.kdSum / val.count),
      keywordCount: val.count,
      sampleKeywords: val.samples,
    }))
    .sort((a, b) => b.totalVolume - a.totalVolume);

  const totalVolume = keywords.reduce((sum, k) => sum + k.volume, 0);
  const avgKd = Math.round(keywords.reduce((sum, k) => sum + k.kd, 0) / keywords.length);
  const avgCpc = Math.round((keywords.reduce((sum, k) => sum + k.cpc, 0) / keywords.length) * 100) / 100;
  const aiOverviewRate = Math.round(
    (keywords.filter((k) => k.serpFeatures.includes('AI Overviews')).length / keywords.length) * 100
  );

  return {
    query,
    range,
    country: isEn ? 'United States' : 'Indonesia',
    summary: {
      totalKeywords: keywords.length,
      totalVolume,
      avgKd,
      avgCpc,
      aiOverviewRate,
    },
    overallTrend: buildTrend(totalVolume, range, seed + 7),
    keywords,
    questions,
    clusters,
  };
}

// ---------- Web Analytics Engine ----------

export function getWebAnalytics(projectId: string, range: TimeRange = '30d'): WebAnalyticsResponse {
  ensureStore(projectId);
  const seed = hashString(`${projectId}:analytics:${range}`);
  const rand = seededRand(seed);
  const { labels, multiplier } = getTimeLabels(range);
  const baseMonthly = projectId === 'proj-amex' ? 27410 : 48620;
  const totalUnique = Math.round(baseMonthly * multiplier * (0.94 + rand() * 0.12));
  const totalVisits = Math.round(totalUnique * 1.38);

  const timeseries: AnalyticsTimeseriesPoint[] = labels.map((label, idx) => {
    const wave = 0.78 + Math.sin(idx * 0.8 + rand() * 0.9) * 0.24 + (idx / labels.length) * 0.16;
    const visitors = Math.round((totalUnique / labels.length) * wave);
    const visits = Math.round(visitors * (1.28 + rand() * 0.2));
    const pageviews = Math.round(visits * (2.4 + rand() * 0.6));
    const aiReferrals = Math.round(visitors * (0.075 + (idx / labels.length) * 0.04));
    return { label, visitors, visits, pageviews, aiReferrals };
  });

  const s = (pct: number) => Math.round(totalUnique * (pct / 100));

  return {
    projectId,
    range,
    liveVisitors: Math.round(18 + rand() * 42),
    summary: {
      uniqueVisitors: totalUnique,
      totalVisits,
      viewsPerVisit: Math.round((2.5 + rand() * 0.8) * 10) / 10,
      avgDurationSec: Math.round(168 + rand() * 64),
      aiTrafficShare: 9.4,
      deltaVisitors: Math.round((14 + rand() * 18) * 10) / 10,
      deltaVisits: Math.round((11 + rand() * 16) * 10) / 10,
      deltaDuration: Math.round((6 + rand() * 12) * 10) / 10,
    },
    timeseries,
    sources: [
      { source: 'Google Organic', category: 'organic', visitors: s(51.4), share: 51.4, delta: 16.2 },
      { source: 'Direct / None', category: 'direct', visitors: s(20.1), share: 20.1, delta: 4.5 },
      { source: 'ChatGPT Referral', category: 'ai', visitors: s(5.1), share: 5.1, delta: 68.4 },
      { source: 'Instagram / Social', category: 'social', visitors: s(11.3), share: 11.3, delta: 9.8 },
      { source: 'Perplexity AI', category: 'ai', visitors: s(2.7), share: 2.7, delta: 54.1 },
      { source: 'Gemini Referral', category: 'ai', visitors: s(1.6), share: 1.6, delta: 42.9 },
      { source: 'YouTube & Media', category: 'referral', visitors: s(7.8), share: 7.8, delta: -2.1 },
    ],
    pages:
      projectId === 'proj-amex'
        ? [
            { path: '/blog/riset-keyword', title: 'Cara Riset Keyword Google', visitors: s(24.2), viewsPerVisit: 3.1, bounceRate: 38.2 },
            { path: '/layanan/seo', title: 'Layanan SEO Indonesia', visitors: s(19.5), viewsPerVisit: 2.8, bounceRate: 41.0 },
            { path: '/tools/site-audit', title: 'Site Audit Gratis', visitors: s(16.1), viewsPerVisit: 3.4, bounceRate: 34.5 },
            { path: '/', title: 'Beranda', visitors: s(14.8), viewsPerVisit: 2.2, bounceRate: 46.3 },
            { path: '/blog/core-web-vitals', title: 'Optimasi Core Web Vitals', visitors: s(9.4), viewsPerVisit: 2.6, bounceRate: 42.8 },
          ]
        : [
            { path: '/aplikasi-kasir', title: 'Aplikasi Kasir Modern', visitors: s(26.4), viewsPerVisit: 3.2, bounceRate: 36.1 },
            { path: '/gratis', title: 'Aplikasi Kasir Gratis', visitors: s(21.8), viewsPerVisit: 2.9, bounceRate: 39.4 },
            { path: '/solusi/umkm', title: 'Solusi POS UMKM', visitors: s(14.2), viewsPerVisit: 2.5, bounceRate: 42.7 },
            { path: '/blog/panduan-kasir', title: 'Panduan Pakai Kasir', visitors: s(11.6), viewsPerVisit: 3.0, bounceRate: 44.1 },
            { path: '/', title: 'Beranda', visitors: s(10.5), viewsPerVisit: 2.1, bounceRate: 48.2 },
          ],
    countries: [
      { country: 'Indonesia', code: 'ID', visitors: s(79.4), share: 79.4 },
      { country: 'Singapore', code: 'SG', visitors: s(7.2), share: 7.2 },
      { country: 'Malaysia', code: 'MY', visitors: s(6.5), share: 6.5 },
      { country: 'United States', code: 'US', visitors: s(4.1), share: 4.1 },
      { country: 'Australia', code: 'AU', visitors: s(2.8), share: 2.8 },
    ],
    devices: [
      { device: 'Mobile', visitors: s(61.5), share: 61.5 },
      { device: 'Desktop', visitors: s(34.2), share: 34.2 },
      { device: 'Tablet', visitors: s(4.3), share: 4.3 },
    ],
    events: [
      { event: 'Click CTA "Coba Gratis"', count: Math.round(totalVisits * 0.084), conversionRate: 8.4, delta: 19.2 },
      { event: 'Sign Up Form Submit', count: Math.round(totalVisits * 0.036), conversionRate: 3.6, delta: 12.7 },
      { event: 'Download Brochure / App', count: Math.round(totalVisits * 0.029), conversionRate: 2.9, delta: 7.4 },
      { event: 'Chat WhatsApp Click', count: Math.round(totalVisits * 0.048), conversionRate: 4.8, delta: 24.5 },
    ],
  };
}

// ---------- Rank Tracker Engine ----------

export function getRankTracker(projectId: string): RankTrackerResponse {
  ensureStore(projectId);
  const keywords = globalStore.__amexSeoTracked![projectId];
  const avgPos =
    keywords.length > 0
      ? Math.round((keywords.reduce((acc, k) => acc + k.positionDesktop, 0) / keywords.length) * 10) / 10
      : 0;
  const prevAvg =
    keywords.length > 0
      ? keywords.reduce((acc, k) => acc + k.previousDesktop, 0) / keywords.length
      : 0;
  const trafficEst = keywords.reduce((acc, k) => acc + k.trafficEst, 0);
  const totalVol = Math.max(1, keywords.reduce((acc, k) => acc + k.volume, 0));
  const sov = Math.min(48, Math.round((trafficEst / totalVol) * 1000) / 10);

  const b1 = keywords.filter((k) => k.positionDesktop <= 3).length;
  const b2 = keywords.filter((k) => k.positionDesktop >= 4 && k.positionDesktop <= 10).length;
  const b3 = keywords.filter((k) => k.positionDesktop >= 11 && k.positionDesktop <= 20).length;
  const b4 = keywords.filter((k) => k.positionDesktop >= 21 && k.positionDesktop <= 50).length;
  const b5 = keywords.filter((k) => k.positionDesktop > 50).length;

  const project = globalStore.__amexSeoProjects!.find((p) => p.id === projectId);
  const selfDomain = project?.domain || 'kasirku.id';

  const competitors: CompetitorEntry[] =
    projectId === 'proj-amex'
      ? [
          { domain: selfDomain, isSelf: true, shareOfVoice: sov, avgPosition: avgPos, top3Count: b1, top10Count: b1 + b2, estimatedTraffic: trafficEst },
          { domain: 'seomaster.id', shareOfVoice: 28.4, avgPosition: 4.1, top3Count: 5, top10Count: 8, estimatedTraffic: 4890 },
          { domain: 'rankbooster.co.id', shareOfVoice: 19.2, avgPosition: 6.4, top3Count: 3, top10Count: 6, estimatedTraffic: 3120 },
          { domain: 'digitalgrow.id', shareOfVoice: 12.7, avgPosition: 9.8, top3Count: 1, top10Count: 4, estimatedTraffic: 1940 },
        ]
      : [
          { domain: selfDomain, isSelf: true, shareOfVoice: sov, avgPosition: avgPos, top3Count: b1, top10Count: b1 + b2, estimatedTraffic: trafficEst },
          { domain: 'majoo.id', shareOfVoice: 26.8, avgPosition: 3.4, top3Count: 6, top10Count: 9, estimatedTraffic: 18420 },
          { domain: 'mokapos.com', shareOfVoice: 21.3, avgPosition: 4.2, top3Count: 4, top10Count: 8, estimatedTraffic: 15210 },
          { domain: 'qasir.id', shareOfVoice: 14.9, avgPosition: 5.9, top3Count: 3, top10Count: 7, estimatedTraffic: 10340 },
          { domain: 'olsera.com', shareOfVoice: 10.6, avgPosition: 8.1, top3Count: 1, top10Count: 5, estimatedTraffic: 6890 },
        ];

  return {
    projectId,
    summary: {
      avgPosition: avgPos,
      avgPositionDelta: Math.round((prevAvg - avgPos) * 10) / 10,
      shareOfVoice: sov,
      shareOfVoiceDelta: 3.2,
      trafficEst,
      trafficValueUsd: Math.round(trafficEst * 0.42),
      cannibalizedCount: keywords.filter((k) => k.cannibalized).length,
      aiOverviewCount: keywords.filter((k) => k.hasAiOverview).length,
    },
    distribution: [
      { bucket: '#1–3', count: b1, color: '#0071e3' },
      { bucket: '#4–10', count: b2, color: '#34c759' },
      { bucket: '#11–20', count: b3, color: '#ff9f0a' },
      { bucket: '#21–50', count: b4, color: '#af52de' },
      { bucket: '#51–100', count: b5, color: '#8e8e93' },
    ],
    history: [
      { label: 'Jul', avgPosition: Number((avgPos + 3.4).toFixed(1)), shareOfVoice: Number(Math.max(4, sov - 6.8).toFixed(1)), top3: Math.max(0, b1 - 2), top10: Math.max(1, b1 + b2 - 3) },
      { label: 'Agu', avgPosition: Number((avgPos + 2.7).toFixed(1)), shareOfVoice: Number(Math.max(5, sov - 5.1).toFixed(1)), top3: Math.max(1, b1 - 2), top10: Math.max(2, b1 + b2 - 2) },
      { label: 'Sep', avgPosition: Number((avgPos + 1.9).toFixed(1)), shareOfVoice: Number(Math.max(6, sov - 3.6).toFixed(1)), top3: Math.max(1, b1 - 1), top10: Math.max(2, b1 + b2 - 2) },
      { label: 'Okt', avgPosition: Number((avgPos + 1.1).toFixed(1)), shareOfVoice: Number(Math.max(7, sov - 2.2).toFixed(1)), top3: Math.max(1, b1 - 1), top10: Math.max(2, b1 + b2 - 1) },
      { label: 'Nov', avgPosition: Number((avgPos + 0.5).toFixed(1)), shareOfVoice: Number(Math.max(8, sov - 1.1).toFixed(1)), top3: b1, top10: Math.max(2, b1 + b2 - 1) },
      { label: 'Des', avgPosition: avgPos, shareOfVoice: sov, top3: b1, top10: b1 + b2 },
    ],
    keywords,
    competitors,
  };
}

export function addTrackedKeyword(projectId: string, keyword: string, targetUrl = '/'): RankEntry {
  ensureStore(projectId);
  const rand = seededRand(hashString(keyword + Date.now()));
  const pos = Math.floor(4 + rand() * 18);
  const volume = Math.floor(900 + rand() * 6500);
  const entry: RankEntry = {
    id: `rk-${Date.now()}`,
    keyword: keyword.trim().toLowerCase(),
    targetUrl: targetUrl.startsWith('/') ? targetUrl : `/${targetUrl}`,
    rankingUrl: targetUrl.startsWith('/') ? targetUrl : `/${targetUrl}`,
    positionDesktop: pos,
    previousDesktop: pos + Math.floor(rand() * 5),
    positionMobile: Math.max(1, pos + Math.floor(rand() * 3 - 1)),
    previousMobile: pos + Math.floor(rand() * 5),
    volume,
    trafficEst: Math.round(volume * (pos <= 3 ? 0.25 : pos <= 10 ? 0.1 : 0.03)),
    kd: Math.floor(18 + rand() * 44),
    serpFeatures: ['People Also Ask', ...(rand() > 0.45 ? ['AI Overviews'] : [])],
    hasAiOverview: rand() > 0.45,
    ownsSnippet: false,
    cannibalized: false,
    intent: 'commercial',
  };
  globalStore.__amexSeoTracked![projectId].unshift(entry);
  return entry;
}

export function removeTrackedKeyword(projectId: string, id: string): boolean {
  ensureStore(projectId);
  const list = globalStore.__amexSeoTracked![projectId];
  const next = list.filter((k) => k.id !== id);
  globalStore.__amexSeoTracked![projectId] = next;
  return next.length !== list.length;
}

// ---------- Site Audit Engine ----------

export function getSiteAudit(projectId: string): SiteAuditResponse {
  ensureStore(projectId);
  const issues = globalStore.__amexSeoIssues![projectId];
  const meta = globalStore.__amexSeoCrawled![projectId];
  const unfixedErrors = issues.filter((i) => i.severity === 'error' && !i.fixed);
  const unfixedWarnings = issues.filter((i) => i.severity === 'warning' && !i.fixed);
  const unfixedNotices = issues.filter((i) => i.severity === 'notice' && !i.fixed);
  const fixedIssues = issues.filter((i) => i.fixed);

  const errorUrls = unfixedErrors.reduce((sum, i) => sum + i.affectedUrls, 0);
  const healthScore = Math.max(42, Math.min(100, Math.round(((meta.crawledUrls - errorUrls) / meta.crawledUrls) * 100)));

  return {
    projectId,
    lastCrawledAt: meta.lastCrawledAt,
    crawledUrls: meta.crawledUrls,
    healthScore,
    counts: {
      errors: unfixedErrors.length,
      warnings: unfixedWarnings.length,
      notices: unfixedNotices.length,
      fixed: fixedIssues.length,
    },
    coreWebVitals: [
      {
        metric: 'LCP',
        value: unfixedWarnings.some((i) => i.id === 'iss-4') ? 2.8 : 1.7,
        unit: 's',
        thresholdGood: 2.5,
        thresholdWarn: 4.0,
        status: unfixedWarnings.some((i) => i.id === 'iss-4') ? 'needs_improvement' : 'good',
        descriptionId: 'Kecepatan muat elemen visual utama (Largest Contentful Paint).',
        descriptionEn: 'Loading speed of the largest visible element (Largest Contentful Paint).',
      },
      {
        metric: 'CLS',
        value: 0.06,
        unit: '',
        thresholdGood: 0.1,
        thresholdWarn: 0.25,
        status: 'good',
        descriptionId: 'Stabilitas tata letak visual agar tidak bergeser saat dimuat.',
        descriptionEn: 'Visual stability preventing unexpected layout shifts during load.',
      },
      {
        metric: 'INP',
        value: 148,
        unit: 'ms',
        thresholdGood: 200,
        thresholdWarn: 500,
        status: 'good',
        descriptionId: 'Responsivitas halaman terhadap klik & interaksi pengguna.',
        descriptionEn: 'Page responsiveness to user clicks, taps, and keyboard input.',
      },
    ],
    issues,
    summaryRecommendationId:
      unfixedErrors.length > 0
        ? `Prioritaskan perbaikan ${unfixedErrors.length} error kritis (${errorUrls} URL terdampak) terlebih dahulu untuk menaikkan Health Score dari ${healthScore}% menuju 96%+. Setelah itu, optimalkan gambar hero LCP dan pasang FAQPage schema agar visibilitas di Google & AI Overviews meningkat.`
        : `Luar biasa! Seluruh error kritis telah ditandai selesai. Health Score situsmu saat ini ${healthScore}%. Fokus selanjutnya adalah memoles warning minor (meta description & schema FAQPage) untuk memaksimalkan CTR organik.`,
    summaryRecommendationEn:
      unfixedErrors.length > 0
        ? `Fix the ${unfixedErrors.length} critical errors (${errorUrls} affected URLs) first to lift your Health Score from ${healthScore}% toward 96%+. Then optimize hero LCP images and add FAQPage schema to boost Google & AI Overviews visibility.`
        : `Great job! All critical errors are marked fixed and your Health Score is ${healthScore}%. Focus next on remaining warnings (meta descriptions & FAQPage schema) to maximize organic CTR.`,
  };
}

export function toggleSiteIssue(projectId: string, issueId: string, fixed: boolean): SiteAuditResponse {
  ensureStore(projectId);
  const list = globalStore.__amexSeoIssues![projectId];
  const target = list.find((i) => i.id === issueId);
  if (target) target.fixed = fixed;
  return getSiteAudit(projectId);
}

export function recrawlSite(projectId: string): SiteAuditResponse {
  ensureStore(projectId);
  globalStore.__amexSeoCrawled![projectId].lastCrawledAt = new Date().toISOString();
  return getSiteAudit(projectId);
}
