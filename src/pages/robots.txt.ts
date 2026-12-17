import type { APIRoute } from 'astro';
import { href } from '../lib/i18n';
export const GET: APIRoute = ({ site }) =>
  new Response(`User-agent: *\nAllow: /\n\nSitemap: ${site ? site.origin : ''}${href('en', 'sitemap.xml')}\n`);
