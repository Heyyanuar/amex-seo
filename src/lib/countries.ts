export interface CountryLocale {
  code: string;
  label: string;
  lang: 'id' | 'en';
  region: 'asia' | 'global';
}

export const COUNTRY_LOCALES: CountryLocale[] = [
  // Asia Focus
  { code: 'ID', label: 'Indonesia (id-ID)', lang: 'id', region: 'asia' },
  { code: 'MY', label: 'Malaysia (ms-MY)', lang: 'en', region: 'asia' },
  { code: 'SG', label: 'Singapore (en-SG)', lang: 'en', region: 'asia' },
  { code: 'TH', label: 'Thailand (th-TH)', lang: 'en', region: 'asia' },
  { code: 'PH', label: 'Philippines (en-PH)', lang: 'en', region: 'asia' },
  { code: 'VN', label: 'Vietnam (vi-VN)', lang: 'en', region: 'asia' },
  { code: 'JP', label: 'Japan (ja-JP)', lang: 'en', region: 'asia' },
  { code: 'KR', label: 'South Korea (ko-KR)', lang: 'en', region: 'asia' },
  { code: 'IN', label: 'India (en-IN)', lang: 'en', region: 'asia' },
  { code: 'TW', label: 'Taiwan (zh-TW)', lang: 'en', region: 'asia' },
  { code: 'HK', label: 'Hong Kong (zh-HK)', lang: 'en', region: 'asia' },
  { code: 'BD', label: 'Bangladesh (bn-BD)', lang: 'en', region: 'asia' },
  { code: 'PK', label: 'Pakistan (en-PK)', lang: 'en', region: 'asia' },
  { code: 'AE', label: 'United Arab Emirates (en-AE)', lang: 'en', region: 'asia' },
  { code: 'SA', label: 'Saudi Arabia (ar-SA)', lang: 'en', region: 'asia' },
  // Global
  { code: 'US', label: 'United States (en-US)', lang: 'en', region: 'global' },
  { code: 'GB', label: 'United Kingdom (en-GB)', lang: 'en', region: 'global' },
  { code: 'AU', label: 'Australia (en-AU)', lang: 'en', region: 'global' },
  { code: 'CA', label: 'Canada (en-CA)', lang: 'en', region: 'global' },
  { code: 'NZ', label: 'New Zealand (en-NZ)', lang: 'en', region: 'global' },
  { code: 'DE', label: 'Germany (de-DE)', lang: 'en', region: 'global' },
  { code: 'FR', label: 'France (fr-FR)', lang: 'en', region: 'global' },
  { code: 'NL', label: 'Netherlands (nl-NL)', lang: 'en', region: 'global' },
  { code: 'ES', label: 'Spain (es-ES)', lang: 'en', region: 'global' },
  { code: 'IT', label: 'Italy (it-IT)', lang: 'en', region: 'global' },
  { code: 'BR', label: 'Brazil (pt-BR)', lang: 'en', region: 'global' },
  { code: 'MX', label: 'Mexico (es-MX)', lang: 'en', region: 'global' },
  { code: 'TR', label: 'Turkey (tr-TR)', lang: 'en', region: 'global' },
];
