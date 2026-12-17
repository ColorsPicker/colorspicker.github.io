// Markup for the FAQ panel (https://microinteractions.dev/faq-panel/). All answers start closed.
const chevron = '<svg class="fqp-chevron" viewBox="0 0 16 16" aria-hidden="true"><path d="M4 6l4 4 4-4"></path></svg>';
export function faqHtml(items: [string, string][]) {
  return `<faq-panel class="fqp"><span class="fqp-panel" aria-hidden="true" data-panel></span>${items
    .map(([q, a]) => `<div class="fqp-item" data-item><h3 class="fqp-heading"><button class="fqp-trigger" type="button" aria-expanded="false" data-trigger><span>${q}</span>${chevron}</button></h3><div class="fqp-answer" role="region" hidden="until-found" data-answer><p class="fqp-text">${a}</p></div></div>`)
    .join('')}</faq-panel>`;
}
