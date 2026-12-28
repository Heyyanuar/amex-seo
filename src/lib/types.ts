export type Language = 'id' | 'en';
export type ThemePreference = 'system' | 'light' | 'dark';
export type TimeRange = '7d' | '30d' | '6m' | '12m';
export type FrequencyRating = 'very_frequent' | 'frequent' | 'rare';
export type SearchIntent = 'informational' | 'commercial' | 'transactional' | 'navigational';
export type IssueSeverity = 'error' | 'warning' | 'notice';
export type PriorityLevel = 'high' | 'medium' | 'low';
export type WidgetSize = 'sm' | 'md' | 'lg';

export interface Project {
  id: string;
  name: string;
  domain: string;
  country: string;
  industry: string;
  healthScore: number;
  monthlyVisits: number;
  trackedKeywords: number;
  shareOfVoice: number;
  createdAt: string;
}

export interface KeywordTrendPoint {
  label: string;
  volume: number;
}

export interface KeywordItem {
  id: string;
  keyword: string;
  volume: number;
  trendDelta: number;
  kd: number;
  trafficPotential: number;
  cpc: number;
  rating: FrequencyRating;
  intent: SearchIntent;
  cluster: string;
  serpFeatures: string[];
  matchType: 'exact' | 'phrase' | 'terms';
  trend: KeywordTrendPoint[];
}

export interface QuestionItem {
  id: string;
  question: string;
  volume: number;
  kd: number;
  rating: FrequencyRating;
  intent: SearchIntent;
  cluster: string;
  featuredSnippet: boolean;
}

export interface KeywordCluster {
  name: string;
  totalVolume: number;
  avgKd: number;
  keywordCount: number;
  sampleKeywords: string[];
}

export interface KeywordResearchResponse {
  query: string;
  range: TimeRange;
  country: string;
  summary: {
    totalKeywords: number;
    totalVolume: number;
    avgKd: number;
    avgCpc: number;
    aiOverviewRate: number;
  };
  overallTrend: KeywordTrendPoint[];
  keywords: KeywordItem[];
  questions: QuestionItem[];
  clusters: KeywordCluster[];
}

export interface AnalyticsTimeseriesPoint {
  label: string;
  visitors: number;
  visits: number;
  pageviews: number;
  aiReferrals: number;
}

export interface AnalyticsSource {
  source: string;
  category: 'organic' | 'direct' | 'social' | 'referral' | 'ai';
  visitors: number;
  share: number;
  delta: number;
}

export interface AnalyticsPage {
  path: string;
  title: string;
  visitors: number;
  viewsPerVisit: number;
  bounceRate: number;
}

export interface AnalyticsCountry {
  country: string;
  code: string;
  visitors: number;
  share: number;
}

export interface AnalyticsDevice {
  device: string;
  visitors: number;
  share: number;
}

export interface CustomEventMetric {
  event: string;
  count: number;
  conversionRate: number;
  delta: number;
}

export interface WebAnalyticsResponse {
  projectId: string;
  range: TimeRange;
  liveVisitors: number;
  summary: {
    uniqueVisitors: number;
    totalVisits: number;
    viewsPerVisit: number;
    avgDurationSec: number;
    aiTrafficShare: number;
    deltaVisitors: number;
    deltaVisits: number;
    deltaDuration: number;
  };
  timeseries: AnalyticsTimeseriesPoint[];
  sources: AnalyticsSource[];
  pages: AnalyticsPage[];
  countries: AnalyticsCountry[];
  devices: AnalyticsDevice[];
  events: CustomEventMetric[];
}

export interface RankEntry {
  id: string;
  keyword: string;
  targetUrl: string;
  rankingUrl: string;
  positionDesktop: number;
  previousDesktop: number;
  positionMobile: number;
  previousMobile: number;
  volume: number;
  trafficEst: number;
  kd: number;
  serpFeatures: string[];
  hasAiOverview: boolean;
  ownsSnippet: boolean;
  cannibalized: boolean;
  cannibalizedUrls?: string[];
  intent: SearchIntent;
}

export interface CompetitorEntry {
  domain: string;
  isSelf?: boolean;
  shareOfVoice: number;
  avgPosition: number;
  top3Count: number;
  top10Count: number;
  estimatedTraffic: number;
}

export interface RankHistoryPoint {
  label: string;
  avgPosition: number;
  shareOfVoice: number;
  top3: number;
  top10: number;
}

export interface RankTrackerResponse {
  projectId: string;
  summary: {
    avgPosition: number;
    avgPositionDelta: number;
    shareOfVoice: number;
    shareOfVoiceDelta: number;
    trafficEst: number;
    trafficValueUsd: number;
    cannibalizedCount: number;
    aiOverviewCount: number;
  };
  distribution: {
    bucket: string;
    count: number;
    color: string;
  }[];
  history: RankHistoryPoint[];
  keywords: RankEntry[];
  competitors: CompetitorEntry[];
}

export interface SiteIssue {
  id: string;
  titleId: string;
  titleEn: string;
  category: 'crawl' | 'performance' | 'onpage' | 'schema' | 'links' | 'mobile';
  severity: IssueSeverity;
  priority: PriorityLevel;
  affectedUrls: number;
  sampleUrls: string[];
  summaryId: string;
  summaryEn: string;
  solutionId: string;
  solutionEn: string;
  impactId: string;
  impactEn: string;
  fixed: boolean;
}

export interface CoreWebVital {
  metric: 'LCP' | 'CLS' | 'INP';
  value: number;
  unit: string;
  thresholdGood: number;
  thresholdWarn: number;
  status: 'good' | 'needs_improvement' | 'poor';
  descriptionId: string;
  descriptionEn: string;
}

export interface SiteAuditResponse {
  projectId: string;
  lastCrawledAt: string;
  crawledUrls: number;
  healthScore: number;
  counts: {
    errors: number;
    warnings: number;
    notices: number;
    fixed: number;
  };
  coreWebVitals: CoreWebVital[];
  issues: SiteIssue[];
  summaryRecommendationId: string;
  summaryRecommendationEn: string;
}

export interface BentoWidgetConfig {
  id: string;
  size: WidgetSize;
  visible: boolean;
}

export interface AuthUserProfile {
  uid: string;
  email: string;
  displayName: string;
  photoURL: string | null;
  provider: 'firebase' | 'demo';
}
