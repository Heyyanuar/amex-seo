import type { MetadataRoute } from 'next';
import { BLOG_POSTS } from '@/lib/blog';
import { LEARN_CHAPTERS } from '@/lib/learn';

const SITE_URL = 'https://amexseo.my.id';

export default function sitemap(): MetadataRoute.Sitemap {
  const staticRoutes = [
    { url: SITE_URL, changeFrequency: 'weekly' as const, priority: 1.0 },
    { url: `${SITE_URL}/blog`, changeFrequency: 'weekly' as const, priority: 0.9 },
    { url: `${SITE_URL}/learn`, changeFrequency: 'weekly' as const, priority: 0.9 },
    { url: `${SITE_URL}/privacy`, changeFrequency: 'monthly' as const, priority: 0.3 },
    { url: `${SITE_URL}/terms`, changeFrequency: 'monthly' as const, priority: 0.3 },
    { url: `${SITE_URL}/refund`, changeFrequency: 'monthly' as const, priority: 0.3 },
  ];

  const blogRoutes = BLOG_POSTS.map((post) => ({
    url: `${SITE_URL}/blog/${post.slug}`,
    lastModified: new Date(post.publishedAt),
    changeFrequency: 'monthly' as const,
    priority: 0.85,
  }));

  const learnRoutes = LEARN_CHAPTERS.filter((c) => c.status === 'published').map((c) => ({
    url: `${SITE_URL}/learn/${c.slug}`,
    changeFrequency: 'monthly' as const,
    priority: 0.85,
  }));

  return [...staticRoutes, ...blogRoutes, ...learnRoutes];
}
