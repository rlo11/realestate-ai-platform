# web — front-end modules

The hand-written front-end of the public marketing site: **vanilla JavaScript
and CSS, no framework and no build step.** Included here as a code sample; the
brand-specific HTML pages and imagery are omitted from this showcase.

## Conventions (enforced throughout)

- **No `innerHTML`.** DOM is built with `createElement` / `textContent` /
  `insertAdjacentHTML` to avoid injection.
- **No arrow functions.** `var` + `function()` only — a deliberate house style
  for maximum browser reach and readability.
- **Bilingual ES/EN** via `data-lang` attributes and a runtime toggle.
- **Mobile-first, dark/light theming** via CSS custom properties.

## What's here

| File | Role |
|------|------|
| `js/nav.js`, `js/footer.js` | Component injection (shared nav/footer). |
| `js/site.js` | Theme + language toggle, scroll reveals. |
| `js/availability.js`, `js/calculators.js`, `js/currency.js` | Live unit availability, ROI/mortgage calculators, FX conversion. |
| `js/gallery.js`, `js/proj-sticky.js` | Accessible lightbox (role=dialog, keyboard + touch nav, `prefers-reduced-motion`), sticky pricing bar. |
| `js/chatwoot.js`, `js/contact.js` | Chat widget bootstrap + contact-form submission. |
| `css/site.css` | Design system: tokens, components, responsive, dark/light. |
