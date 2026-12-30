import { NextRequest, NextResponse } from 'next/server';
import { validateApiKeyIfPresent } from '@/lib/api-auth';
import { getD1 } from '@/lib/d1';
import type { SiteIssue } from '@/lib/types';

async function getPageSpeedApiKey(): Promise<string | null> {
  if (process.env.GOOGLE_PAGESPEED_API_KEY) return process.env.GOOGLE_PAGESPEED_API_KEY;
  try {
    const mod = (await import('cloudflare:workers')) as {
      env?: { GOOGLE_PAGESPEED_API_KEY?: string };
    };
    return mod?.env?.GOOGLE_PAGESPEED_API_KEY ?? null;
  } catch {
    return null;
  }
}

interface PageSpeedOpportunity {
  id: string;
  title: string;
  displayValue: string;
  savingsMs: number;
}

interface PageSpeedSummary {
  strategy: 'mobile' | 'desktop';
  performanceScore: number | null;
  seoScore: number | null;
  lcpMs: number | null;
  cls: number | null;
  inpMs: number | null;
  fcpMs: number | null;
  opportunities?: PageSpeedOpportunity[];
  error?: string;
}

async function fetchPageSpeed(url: string, strategy: 'mobile' | 'desktop' = 'mobile'): Promise<PageSpeedSummary | null> {
  try {
    const key = await getPageSpeedApiKey();
    const qs = new URLSearchParams({
      url,
      strategy,
    });
    qs.append('category', 'performance');
    qs.append('category', 'seo');
    if (key) qs.set('key', key);

    const res = await fetch(`https://www.googleapis.com/pagespeedonline/v5/runPagespeed?${qs.toString()}`, {
      signal: AbortSignal.timeout(18000),
    });
    if (!res.ok) {
      return {
        strategy,
        performanceScore: null,
        seoScore: null,
        lcpMs: null,
        cls: null,
        inpMs: null,
        fcpMs: null,
        error: `PageSpeed API HTTP ${res.status}`,
      };
    }
    const json = await res.json();
    const lh = json?.lighthouseResult;
    const audits = lh?.audits || {};
    const perfRaw = lh?.categories?.performance?.score;
    const seoRaw = lh?.categories?.seo?.score;

    const opportunities: PageSpeedOpportunity[] = Object.entries(audits)
      .map(([id, rawAudit]) => {
        const a = rawAudit as {
          title?: string;
          displayValue?: string;
          score?: number | null;
          details?: { type?: string; overallSavingsMs?: number };
        };
        const savingsMs = Math.round(a?.details?.overallSavingsMs || 0);
        if (a?.details?.type !== 'opportunity' || savingsMs <= 0) return null;
        return {
          id,
          title: a.title || id,
          displayValue: a.displayValue || `${(savingsMs / 1000).toFixed(2)}s`,
          savingsMs,
        };
      })
      .filter((item): item is PageSpeedOpportunity => Boolean(item))
      .sort((a, b) => b.savingsMs - a.savingsMs)
      .slice(0, 5);

    return {
      strategy,
      performanceScore: typeof perfRaw === 'number' ? Math.round(perfRaw * 100) : null,
      seoScore: typeof seoRaw === 'number' ? Math.round(seoRaw * 100) : null,
      lcpMs: typeof audits['largest-contentful-paint']?.numericValue === 'number'
        ? Math.round(audits['largest-contentful-paint'].numericValue)
        : null,
      cls: typeof audits['cumulative-layout-shift']?.numericValue === 'number'
        ? Math.round(audits['cumulative-layout-shift'].numericValue * 1000) / 1000
        : null,
      inpMs: typeof audits['interaction-to-next-paint']?.numericValue === 'number'
        ? Math.round(audits['interaction-to-next-paint'].numericValue)
        : typeof audits['max-potential-fid']?.numericValue === 'number'
        ? Math.round(audits['max-potential-fid'].numericValue)
        : null,
      fcpMs: typeof audits['first-contentful-paint']?.numericValue === 'number'
        ? Math.round(audits['first-contentful-paint'].numericValue)
        : null,
      opportunities,
    };
  } catch (err) {
    return {
      strategy,
      performanceScore: null,
      seoScore: null,
      lcpMs: null,
      cls: null,
      inpMs: null,
      fcpMs: null,
      error: err instanceof Error ? err.message : 'PageSpeed timeout',
    };
  }
}

function normalizeUrl(raw: string): string | null {
  const trimmed = raw.trim();
  if (!trimmed) return null;
  const withProto = /^https?:\/\//i.test(trimmed) ? trimmed : `https://${trimmed}`;
  try {
    const parsed = new URL(withProto);
    if (!['http:', 'https:'].includes(parsed.protocol)) return null;
    // Block localhost / private IP ranges
    const host = parsed.hostname.toLowerCase();
    if (
      host === 'localhost' ||
      host === '127.0.0.1' ||
      host === '0.0.0.0' ||
      host.startsWith('10.') ||
      host.startsWith('192.168.') ||
      host.endsWith('.local')
    ) {
      return null;
    }
    return parsed.toString();
  } catch {
    return null;
  }
}

function extractTagContent(html: string, regex: RegExp): string {
  const m = html.match(regex);
  return m?.[1]?.replace(/\s+/g, ' ').trim() || '';
}

function extractMeta(html: string, name: string, attr: 'name' | 'property' = 'name'): string {
  const re1 = new RegExp(
    `<meta[^>]*${attr}=["']${name}["'][^>]*content=["']([^"']*)["'][^>]*>`,
    'i'
  );
  const re2 = new RegExp(
    `<meta[^>]*content=["']([^"']*)["'][^>]*${attr}=["']${name}["'][^>]*>`,
    'i'
  );
  return extractTagContent(html, re1) || extractTagContent(html, re2);
}

export async function POST(req: NextRequest) {
  const keyCheck = await validateApiKeyIfPresent(req);
  if (!keyCheck.ok) return keyCheck.response;
  try {
    const body = await req.json();
    const targetUrl = normalizeUrl(String(body?.url || ''));
    if (!targetUrl) {
      return NextResponse.json(
        { error: 'URL tidak valid. Masukkan domain publik seperti https://example.com' },
        { status: 400 }
      );
    }

    const start = Date.now();
    const response = await fetch(targetUrl, {
      method: 'GET',
      redirect: 'follow',
      headers: {
        'User-Agent': 'AMEX-SEO-Bot/1.0 (+https://amexseo.my.id)',
        Accept: 'text/html,application/xhtml+xml',
      },
      signal: AbortSignal.timeout(12000),
    });
    const ttfbMs = Date.now() - start;
    const html = await response.text();
    const htmlSizeKb = Math.round((new TextEncoder().encode(html).length / 1024) * 10) / 10;

    // Extract key on-page SEO signals (edge-safe, zero Node-only deps)
    const title = extractTagContent(html, /<title[^>]*>([\s\S]*?)<\/title>/i);
    const metaDesc = extractMeta(html, 'description', 'name');
    const canonical = extractTagContent(
      html,
      /<link[^>]*rel=["']canonical["'][^>]*href=["']([^"']*)["'][^>]*>/i
    );
    const viewport = extractMeta(html, 'viewport', 'name');
    const ogTitle = extractMeta(html, 'og:title', 'property');
    const ogDesc = extractMeta(html, 'og:description', 'property');
    const robots = extractMeta(html, 'robots', 'name');
    const hasHttps = response.url.startsWith('https://');
    const redirected = response.redirected;

    const h1Matches = html.match(/<h1[\s>]/gi) || [];
    const h1Count = h1Matches.length;

    const imgTags = html.match(/<img\b[^>]*>/gi) || [];
    const missingAltCount = imgTags.filter((tag) => {
      const altMatch = tag.match(/alt=["']([^"']*)["']/i);
      return !altMatch || !altMatch[1].trim();
    }).length;

    const schemaBlocks = html.match(/<script[^>]*type=["']application\/ld\+json["'][^>]*>/gi) || [];
    const hasSchema = schemaBlocks.length > 0;
    const hasFaqSchema = /FAQPage/i.test(html);

    const anchorTags = html.match(/<a\b[^>]*href=["'][^"']+["'][^>]*>/gi) || [];
    const totalLinks = anchorTags.length;

    const issues: SiteIssue[] = [];
    let score = 100;

    if (response.status >= 400) {
      score -= 35;
      issues.push({
        id: 'live-status',
        titleId: `Status HTTP Bermasalah (${response.status})`,
        titleEn: `HTTP Error Status (${response.status})`,
        category: 'crawl',
        severity: 'error',
        priority: 'high',
        affectedUrls: 1,
        sampleUrls: [response.url],
        summaryId: `Halaman mengembalikan status HTTP ${response.status} sehingga tidak dapat diindeks dengan baik oleh Google.`,
        summaryEn: `The page returned HTTP ${response.status}, preventing proper Google indexation.`,
        solutionId: 'Pastikan halaman mengembalikan status HTTP 200 OK atau arahkan dengan 301 redirect ke URL aktif.',
        solutionEn: 'Ensure the page responds with HTTP 200 OK or redirect with 301 to a live page.',
        impactId: 'Kritis: halaman berisiko dihapus dari indeks pencarian Google.',
        impactEn: 'Critical: page risks being dropped from search results.',
        fixed: false,
      });
    }

    if (!hasHttps) {
      score -= 15;
      issues.push({
        id: 'live-https',
        titleId: 'Belum Menggunakan HTTPS',
        titleEn: 'Missing HTTPS Encryption',
        category: 'crawl',
        severity: 'error',
        priority: 'high',
        affectedUrls: 1,
        sampleUrls: [response.url],
        summaryId: 'URL akhir masih menggunakan HTTP tanpa enkripsi TLS/SSL.',
        summaryEn: 'The final URL is still served over insecure HTTP.',
        solutionId: 'Aktifkan SSL/TLS (mis. Cloudflare Full Strict) dan paksa redirect HTTP ke HTTPS.',
        solutionEn: 'Enable SSL/TLS and enforce HTTP-to-HTTPS 301 redirects.',
        impactId: 'Meningkatkan keamanan, kepercayaan pengguna, dan sinyal ranking Google.',
        impactEn: 'Improves trust, security, and Google ranking signals.',
        fixed: false,
      });
    }

    if (!title) {
      score -= 16;
      issues.push({
        id: 'live-title-missing',
        titleId: 'Tag <title> Tidak Ditemukan',
        titleEn: 'Missing <title> Tag',
        category: 'onpage',
        severity: 'error',
        priority: 'high',
        affectedUrls: 1,
        sampleUrls: [response.url],
        summaryId: 'Halaman ini tidak memiliki judul <title> yang sangat penting untuk CTR dan pemahaman topik.',
        summaryEn: 'This page lacks a <title> tag, which is vital for CTR and relevance.',
        solutionId: 'Tambahkan tag <title> unik sepanjang 45–60 karakter dengan kata kunci utama.',
        solutionEn: 'Add a unique 45–60 character <title> tag featuring the target keyword.',
        impactId: 'Potensi peningkatan CTR & relevansi keyword yang besar.',
        impactEn: 'Major lift in organic CTR and keyword relevance.',
        fixed: false,
      });
    } else if (title.length < 25 || title.length > 65) {
      score -= 5;
      issues.push({
        id: 'live-title-len',
        titleId: `Panjang <title> Kurang Ideal (${title.length} karakter)`,
        titleEn: `Suboptimal <title> Length (${title.length} chars)`,
        category: 'onpage',
        severity: 'warning',
        priority: 'medium',
        affectedUrls: 1,
        sampleUrls: [response.url],
        summaryId: `Judul "${title.slice(0, 60)}" sebaiknya berada di rentang 40–60 karakter agar tidak terpotong di SERP.`,
        summaryEn: `Title "${title.slice(0, 60)}" should ideally be 40–60 characters to avoid SERP truncation.`,
        solutionId: 'Sesuaikan panjang judul menjadi padat, jelas, dan memuat keyword utama di awal.',
        solutionEn: 'Tighten the title to 40–60 characters with the primary keyword near the front.',
        impactId: 'Tampilan snippet di Google lebih rapi & menarik diklik.',
        impactEn: 'Cleaner search snippets and improved click-through rate.',
        fixed: false,
      });
    }

    if (!metaDesc) {
      score -= 10;
      issues.push({
        id: 'live-meta-desc',
        titleId: 'Meta Description Kosong',
        titleEn: 'Missing Meta Description',
        category: 'onpage',
        severity: 'warning',
        priority: 'medium',
        affectedUrls: 1,
        sampleUrls: [response.url],
        summaryId: 'Google akan memotong teks acak dari halaman jika meta description belum ditulis.',
        summaryEn: 'Without a meta description, Google pulls arbitrary snippet text from the page.',
        solutionId: 'Tambahkan <meta name="description"> sepanjang 120–155 karakter lengkap dengan ajakan bertindak (CTA).',
        solutionEn: 'Add a compelling 120–155 character <meta name="description"> with a clear CTA.',
        impactId: 'Potensi kenaikan CTR organik 8%–15%.',
        impactEn: 'Estimated 8%–15% organic CTR improvement.',
        fixed: false,
      });
    }

    if (!canonical) {
      score -= 7;
      issues.push({
        id: 'live-canonical',
        titleId: 'Tag Canonical Belum Terpasang',
        titleEn: 'Missing Canonical Tag',
        category: 'onpage',
        severity: 'warning',
        priority: 'medium',
        affectedUrls: 1,
        sampleUrls: [response.url],
        summaryId: 'Tidak ditemukan <link rel="canonical"> sehingga URL berparameter berisiko dianggap duplikat.',
        summaryEn: 'No <link rel="canonical"> tag was found, risking duplicate content on parameterized URLs.',
        solutionId: `Tambahkan <link rel="canonical" href="${response.url}" /> di dalam <head>.`,
        solutionEn: `Add <link rel="canonical" href="${response.url}" /> inside <head>.`,
        impactId: 'Memusatkan sinyal peringkat ke satu URL utama.',
        impactEn: 'Consolidates ranking signals onto the preferred URL.',
        fixed: false,
      });
    }

    if (h1Count === 0) {
      score -= 10;
      issues.push({
        id: 'live-h1-missing',
        titleId: 'Heading H1 Tidak Ditemukan',
        titleEn: 'Missing H1 Heading',
        category: 'onpage',
        severity: 'error',
        priority: 'high',
        affectedUrls: 1,
        sampleUrls: [response.url],
        summaryId: 'Struktur heading halaman tidak memiliki tag <h1> sebagai penanda topik utama.',
        summaryEn: 'The page is missing an <h1> heading defining its primary topic.',
        solutionId: 'Tambahkan tepat satu <h1> yang menggambarkan inti halaman secara jelas.',
        solutionEn: 'Add a single clear <h1> summarizing the main page topic.',
        impactId: 'Memudahkan crawler & AI Search memahami struktur konten.',
        impactEn: 'Helps search bots and AI engines understand page hierarchy.',
        fixed: false,
      });
    } else if (h1Count > 1) {
      score -= 4;
      issues.push({
        id: 'live-h1-multi',
        titleId: `Ditemukan ${h1Count} Tag H1`,
        titleEn: `Multiple H1 Tags (${h1Count})`,
        category: 'onpage',
        severity: 'notice',
        priority: 'low',
        affectedUrls: 1,
        sampleUrls: [response.url],
        summaryId: 'Halaman sebaiknya memiliki 1 tag <h1> utama agar hierarki konten konsisten.',
        summaryEn: 'Pages should ideally use one primary <h1> for a clean outline.',
        solutionId: 'Ubah tag <h1> tambahan menjadi <h2> atau <h3>.',
        solutionEn: 'Convert secondary <h1> elements to <h2> or <h3>.',
        impactId: 'Hierarki dokumen lebih rapi untuk aksesibilitas & SEO.',
        impactEn: 'Cleaner document outline for accessibility and SEO.',
        fixed: false,
      });
    }

    if (missingAltCount > 0) {
      score -= Math.min(10, missingAltCount * 2);
      issues.push({
        id: 'live-img-alt',
        titleId: `${missingAltCount} Gambar Tanpa Alt Text`,
        titleEn: `${missingAltCount} Images Missing Alt Text`,
        category: 'onpage',
        severity: 'warning',
        priority: 'low',
        affectedUrls: 1,
        sampleUrls: [response.url],
        summaryId: `Dari ${imgTags.length} gambar yang ditemukan, ${missingAltCount} belum memiliki atribut alt yang deskriptif.`,
        summaryEn: `${missingAltCount} out of ${imgTags.length} images lack descriptive alt attributes.`,
        solutionId: 'Tambahkan atribut alt="..." singkat dan relevan pada setiap gambar informatif.',
        solutionEn: 'Add concise, descriptive alt="..." attributes to every meaningful image.',
        impactId: 'Meningkatkan aksesibilitas & peluang trafik dari Google Images.',
        impactEn: 'Improves accessibility and Google Images visibility.',
        fixed: false,
      });
    }

    if (!viewport) {
      score -= 10;
      issues.push({
        id: 'live-viewport',
        titleId: 'Meta Viewport Mobile Tidak Ada',
        titleEn: 'Missing Mobile Viewport Meta Tag',
        category: 'mobile',
        severity: 'error',
        priority: 'high',
        affectedUrls: 1,
        sampleUrls: [response.url],
        summaryId: 'Halaman berpotensi tampil tidak responsif di perangkat mobile.',
        summaryEn: 'The page may not scale properly on mobile devices.',
        solutionId: 'Tambahkan <meta name="viewport" content="width=device-width, initial-scale=1" /> di <head>.',
        solutionEn: 'Add <meta name="viewport" content="width=device-width, initial-scale=1" /> to <head>.',
        impactId: 'Wajib untuk Mobile-First Indexing Google.',
        impactEn: 'Essential for Google Mobile-First Indexing.',
        fixed: false,
      });
    }

    if (!hasSchema) {
      score -= 4;
      issues.push({
        id: 'live-schema',
        titleId: 'Structured Data (JSON-LD) Belum Terpasang',
        titleEn: 'No JSON-LD Structured Data Found',
        category: 'schema',
        severity: 'notice',
        priority: 'low',
        affectedUrls: 1,
        sampleUrls: [response.url],
        summaryId: 'Belum ada markup schema JSON-LD yang membantu Google & AI Search menampilkan Rich Results.',
        summaryEn: 'No JSON-LD schema markup was detected for rich results or AI citations.',
        solutionId: 'Tambahkan script application/ld+json (mis. Organization, WebSite, FAQPage, atau Article).',
        solutionEn: 'Inject valid application/ld+json markup (Organization, WebSite, FAQPage, or Article).',
        impactId: 'Meningkatkan peluang tampil di Rich Results & AI Overviews.',
        impactEn: 'Boosts eligibility for Rich Results and AI Overviews.',
        fixed: false,
      });
    }

    if (!ogTitle || !ogDesc) {
      score -= 3;
      issues.push({
        id: 'live-og',
        titleId: 'Tag Open Graph (og:title / og:description) Belum Lengkap',
        titleEn: 'Incomplete Open Graph Tags',
        category: 'onpage',
        severity: 'notice',
        priority: 'low',
        affectedUrls: 1,
        sampleUrls: [response.url],
        summaryId: 'Tampilan preview saat tautan dibagikan ke WhatsApp/LinkedIn/X belum optimal.',
        summaryEn: 'Social sharing previews may look incomplete without Open Graph tags.',
        solutionId: 'Tambahkan meta property="og:title" dan "og:description".',
        solutionEn: 'Add og:title and og:description meta tags.',
        impactId: 'Meningkatkan klik dari trafik media sosial & referral.',
        impactEn: 'Improves click-through from social and messaging shares.',
        fixed: false,
      });
    }

    if (ttfbMs > 1200) {
      score -= 8;
      issues.push({
        id: 'live-ttfb',
        titleId: `TTFB Lambat (${ttfbMs} ms)`,
        titleEn: `Slow TTFB (${ttfbMs} ms)`,
        category: 'performance',
        severity: 'warning',
        priority: 'high',
        affectedUrls: 1,
        sampleUrls: [response.url],
        summaryId: `Waktu respons awal server (${ttfbMs} ms) lebih tinggi dari target ideal (< 800 ms).`,
        summaryEn: `Initial server response time (${ttfbMs} ms) exceeds the ideal target (< 800 ms).`,
        solutionId: 'Gunakan edge caching (Cloudflare CDN) dan kurangi beban query database pada render awal.',
        solutionEn: 'Enable edge caching (Cloudflare CDN) and optimize initial server queries.',
        impactId: 'Mempercepat LCP & pengalaman pengguna secara keseluruhan.',
        impactEn: 'Directly improves LCP and perceived load speed.',
        fixed: false,
      });
    }

    const finalScore = Math.max(0, Math.min(100, score));
    const crawledAt = new Date().toISOString();

    const withPageSpeed = body?.withPageSpeed !== false;
    const strategy = body?.strategy === 'desktop' ? 'desktop' : 'mobile';
    const pageSpeed = withPageSpeed ? await fetchPageSpeed(response.url, strategy) : null;

    const db = await getD1();
    let storedInD1 = false;
    const cwvPayload = pageSpeed && !pageSpeed.error
      ? [
          {
            metric: 'LCP',
            value: pageSpeed.lcpMs != null ? Number((pageSpeed.lcpMs / 1000).toFixed(2)) : 0,
            unit: 's',
            thresholdGood: 2.5,
            thresholdWarn: 4.0,
            status:
              pageSpeed.lcpMs == null || pageSpeed.lcpMs <= 2500
                ? 'good'
                : pageSpeed.lcpMs <= 4000
                ? 'needs_improvement'
                : 'poor',
            descriptionId: 'Kecepatan muat elemen visual utama (Largest Contentful Paint).',
            descriptionEn: 'Loading speed of the largest visible element (Largest Contentful Paint).',
          },
          {
            metric: 'CLS',
            value: pageSpeed.cls ?? 0,
            unit: '',
            thresholdGood: 0.1,
            thresholdWarn: 0.25,
            status:
              (pageSpeed.cls ?? 0) <= 0.1
                ? 'good'
                : (pageSpeed.cls ?? 0) <= 0.25
                ? 'needs_improvement'
                : 'poor',
            descriptionId: 'Stabilitas tata letak visual saat halaman dimuat.',
            descriptionEn: 'Visual stability preventing unexpected layout shifts.',
          },
          {
            metric: 'INP',
            value: pageSpeed.inpMs ?? 0,
            unit: 'ms',
            thresholdGood: 200,
            thresholdWarn: 500,
            status:
              (pageSpeed.inpMs ?? 0) <= 200
                ? 'good'
                : (pageSpeed.inpMs ?? 0) <= 500
                ? 'needs_improvement'
                : 'poor',
            descriptionId: 'Responsivitas halaman terhadap interaksi pengguna.',
            descriptionEn: 'Responsiveness to user clicks, taps, and keyboard input.',
          },
        ]
      : [];

    if (db) {
      try {
        await db
          .prepare(
            'INSERT INTO audit_history (url, status, ttfb_ms, html_size_kb, health_score, issues_count, title, crawled_at, issues_json, cwv_json) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)'
          )
          .bind(
            response.url,
            response.status,
            ttfbMs,
            htmlSizeKb,
            finalScore,
            issues.length,
            title.slice(0, 200),
            crawledAt,
            JSON.stringify(issues),
            JSON.stringify(cwvPayload)
          )
          .run();
        storedInD1 = true;

        // Auto-generate SEO alert notification in D1
        try {
          const domainHost = new URL(response.url).hostname.replace(/^www\./, '');
          const alertId = `al-${Date.now()}-${Math.floor(Math.random() * 900 + 100)}`;
          if (issues.length > 0) {
            const top = issues[0];
            await db
              .prepare(
                'INSERT INTO alerts (id, domain, severity, title, message, is_read, created_at) VALUES (?, ?, ?, ?, ?, 0, ?)'
              )
              .bind(
                alertId,
                domainHost,
                top.severity === 'error' ? 'error' : 'warning',
                `${domainHost}: ${top.titleId}`,
                `Health Score ${finalScore}% (${issues.length} temuan). Saran: ${top.solutionId}`,
                crawledAt
              )
              .run();
          } else {
            await db
              .prepare(
                'INSERT INTO alerts (id, domain, severity, title, message, is_read, created_at) VALUES (?, ?, ?, ?, ?, 0, ?)'
              )
              .bind(
                alertId,
                domainHost,
                'success',
                `${domainHost}: Audit Sehat (${finalScore}%)`,
                'Tidak ditemukan masalah SEO kritis pada pemindaian terbaru.',
                crawledAt
              )
              .run();
          }
        } catch {}
      } catch {}
    }

    return NextResponse.json({
      url: response.url,
      status: response.status,
      redirected,
      hasHttps,
      ttfbMs,
      htmlSizeKb,
      healthScore: finalScore,
      storedInD1,
      pageSpeed,
      signals: {
        title,
        titleLength: title.length,
        metaDescription: metaDesc,
        metaDescriptionLength: metaDesc.length,
        canonical,
        h1Count,
        imgCount: imgTags.length,
        missingAltCount,
        totalLinks,
        hasSchema,
        hasFaqSchema,
        hasViewport: Boolean(viewport),
        robots: robots || 'index, follow (default)',
      },
      issues,
      crawledAt,
    });
  } catch (err) {
    const message = err instanceof Error ? err.message : 'Gagal memindai URL';
    return NextResponse.json({ error: message }, { status: 502 });
  }
}
