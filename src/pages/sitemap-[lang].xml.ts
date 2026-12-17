import type { APIRoute } from 'astro';
import { href, LANGS, type Lang } from '../lib/i18n-core';
import { BUILT, routesFor, xml } from '../lib/sitemap';

export function getStaticPaths() {
  return LANGS.map((lang) => ({ params: { lang } }));
}

export const GET: APIRoute = ({ site, params }) => {
  const origin = site ? site.origin : '';
  const lang = params.lang as Lang;
  const urls = routesFor(lang).map((r) => `<url><loc>${origin}${href(lang, r)}</loc><lastmod>${BUILT}</lastmod></url>`);
  return xml(`<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${urls.join('\n')}\n</urlset>`);
};
