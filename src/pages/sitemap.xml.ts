import type { APIRoute } from 'astro';
import { href, LANGS } from '../lib/i18n-core';
import { BUILT, xml } from '../lib/sitemap';

// Sitemap index: one child sitemap per language. Language alternates live in each page's <link rel="alternate">.
export const GET: APIRoute = ({ site }) => {
  const origin = site ? site.origin : '';
  const items = LANGS.map((l) => `<sitemap><loc>${origin}${href('en', `sitemap-${l}.xml`)}</loc><lastmod>${BUILT}</lastmod></sitemap>`);
  return xml(`<sitemapindex xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${items.join('\n')}\n</sitemapindex>`);
};
