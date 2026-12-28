export type PlanId = 'free' | 'pro' | 'agency';

export interface PlanDefinition {
  id: PlanId;
  name: string;
  priceIdr: number;
  priceLabelId: string;
  priceLabelEn: string;
  descId: string;
  descEn: string;
  featuresId: string[];
  featuresEn: string[];
  highlighted?: boolean;
}

export const PLANS: PlanDefinition[] = [
  {
    id: 'free',
    name: 'Free',
    priceIdr: 0,
    priceLabelId: 'Rp0',
    priceLabelEn: '$0',
    descId: 'Untuk mencoba riset keyword & audit website pertama Anda.',
    descEn: 'For trying keyword research and your first live site audit.',
    featuresId: [
      '1 proyek / domain website',
      '3 pencarian Keyword Explorer / hari',
      '3 Live Site Audit + PageSpeed / hari',
      '10.000 pageview Analytics / bulan',
      '100 request Public API / bulan',
    ],
    featuresEn: [
      '1 website project / domain',
      '3 Keyword Explorer searches / day',
      '3 Live Site Audits + PageSpeed / day',
      '10,000 Analytics pageviews / month',
      '100 Public API requests / month',
    ],
  },
  {
    id: 'pro',
    name: 'Pro',
    priceIdr: 99000,
    priceLabelId: 'Rp99.000',
    priceLabelEn: '$9',
    descId: 'Paling pas untuk pemilik bisnis, kreator, & freelancer SEO.',
    descEn: 'Best for business owners, creators, & SEO freelancers.',
    highlighted: true,
    featuresId: [
      '5 proyek / domain website',
      'Keyword Explorer, Questions & Clusters Unlimited',
      'Live Site Audit + Riwayat D1 Unlimited',
      '200.000 pageview Analytics + AI Referrals',
      '150 tracked keywords + Export CSV/PDF',
      '10.000 request Public API / bulan',
    ],
    featuresEn: [
      '5 website projects / domains',
      'Unlimited Keyword Explorer, Questions & Clusters',
      'Unlimited Live Site Audits + D1 History',
      '200,000 Analytics pageviews + AI Referrals',
      '150 tracked keywords + CSV/PDF Export',
      '10,000 Public API requests / month',
    ],
  },
  {
    id: 'agency',
    name: 'Agency',
    priceIdr: 399000,
    priceLabelId: 'Rp399.000',
    priceLabelEn: '$29',
    descId: 'Untuk agensi digital, tim marketing, dan integrasi API.',
    descEn: 'Built for digital agencies, marketing teams, and API scale.',
    featuresId: [
      '25 proyek / domain klien',
      'Semua fitur Pro tanpa batas',
      '1.000.000+ pageview Analytics / bulan',
      '1.000 tracked keywords + Kompetitor',
      '100.000 request Public API / bulan',
      'Dukungan prioritas (PT Kasio Karya Bangsa)',
    ],
    featuresEn: [
      '25 client website projects / domains',
      'Everything in Pro unlocked',
      '1,000,000+ Analytics pageviews / month',
      '1,000 tracked keywords + Competitors',
      '100,000 Public API requests / month',
      'Priority support (PT Kasio Karya Bangsa)',
    ],
  },
];

export interface PlanLimits {
  maxProjects: number;
  maxKeywordsPerDay: number;
  maxAuditsPerDay: number;
}

export const PLAN_LIMITS: Record<PlanId, PlanLimits> = {
  free: {
    maxProjects: 1,
    maxKeywordsPerDay: 3,
    maxAuditsPerDay: 3,
  },
  pro: {
    maxProjects: 5,
    maxKeywordsPerDay: Infinity,
    maxAuditsPerDay: Infinity,
  },
  agency: {
    maxProjects: 25,
    maxKeywordsPerDay: Infinity,
    maxAuditsPerDay: Infinity,
  },
};

export function getPlanLimits(plan?: string | null): PlanLimits {
  if (plan === 'agency') return PLAN_LIMITS.agency;
  if (plan === 'pro') return PLAN_LIMITS.pro;
  return PLAN_LIMITS.free;
}

export const SUPPORT_EMAIL = 'halo@amexseo.my.id';

export const CREDIT_PACK_5K = {
  id: 'credits5k',
  credits: 5000,
  priceIdr: 50000,
  labelId: 'Top-Up 5.000 Kredit API',
  labelEn: 'Top-Up 5,000 API Credits',
};

export function getPlan(id: string): PlanDefinition | undefined {
  if (id === 'credits5k') {
    return {
      id: 'pro',
      name: '5.000 API Credits',
      priceIdr: CREDIT_PACK_5K.priceIdr,
      priceLabelId: 'Rp50.000',
      priceLabelEn: '$5',
      descId: 'Saldo 5.000 kredit API Pay-as-you-go (tanpa masa kedaluwarsa).',
      descEn: '5,000 Pay-as-you-go API credits (never expires).',
      featuresId: [],
      featuresEn: [],
    };
  }
  if (id === 'test') {
    return {
      id: 'pro',
      name: 'Test Rp1',
      priceIdr: 1,
      priceLabelId: 'Rp1',
      priceLabelEn: 'Rp1',
      descId: 'Uji coba pembayaran Midtrans Rp1 (khusus Superadmin).',
      descEn: 'Rp1 Midtrans payment test (Superadmin only).',
      featuresId: [],
      featuresEn: [],
    };
  }
  return PLANS.find((p) => p.id === id);
}
