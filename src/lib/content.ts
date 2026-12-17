import { contentOf, type Lang } from './i18n';
import type { Tool } from '../i18n/types';
export type { Tool };

export const content = (lang: Lang, tool: Tool) => contentOf(lang, tool);

export function faqLd(lang: Lang, tool: Tool) {
  return JSON.stringify({
    '@context': 'https://schema.org',
    '@type': 'FAQPage',
    mainEntity: contentOf(lang, tool).faq.map(([q, a]) => ({ '@type': 'Question', name: q, acceptedAnswer: { '@type': 'Answer', text: a } })),
  }).replace(/</g, '\\u003c');
}
