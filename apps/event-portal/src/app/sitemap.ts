import { type MetadataRoute } from 'next';

import {
  buildSitemapPaths,
  hreflangLanguages,
  sitemapOrigin,
  toAbsoluteUrl,
} from '@/libs/seo/sitemap-paths';

export const dynamic = 'force-static';

export default function sitemap(): MetadataRoute.Sitemap {
  const origin = sitemapOrigin();
  const lastModified = new Date();

  return buildSitemapPaths().map(({ locale, path, changeFrequency, priority }) => ({
    url: toAbsoluteUrl(origin, locale, path),
    lastModified,
    changeFrequency,
    priority,
    alternates: {
      languages: hreflangLanguages(origin, path),
    },
  }));
}
