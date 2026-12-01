// Page « Les ateliers » : contenu en français ou en anglais, les dix cartes (détail au clic) et le thème.

import { FEARS, UI } from './i18n.js?v=__VERSION__';
import {
  $, $$, esc, card, setupTheme, showCardDetail, initialLang, rememberLang, applyStatic, refreshCardDetail,
} from './shared.js?v=__VERSION__';

let lang = initialLang();

function render() {
  applyStatic(lang);
  document.title = UI[lang].guideTitle;
  $$('[data-lang-block]').forEach((block) => { block.hidden = block.dataset.langBlock !== lang; });
  // En français, les cartes officielles en entier ; en anglais, les cartes de l'outil (noms traduits).
  $$('[data-deck]').forEach((deck) => {
    deck.classList.toggle('deck-strip--full', lang === 'fr');
    deck.innerHTML = Object.keys(FEARS)
      .map((id) => `<li><button type="button" class="deck-card" data-detail="${id}" aria-label="${esc(FEARS[id][lang].name)}">${lang === 'fr'
        ? `<img class="deck-full" src="img/cards/${id}-carte.webp" alt="${esc(`${FEARS[id].fr.name} : ${FEARS[id].fr.quote}`)}" width="720" height="720" loading="lazy">`
        : card(id, lang, 'mcard--board')}</button></li>`)
      .join('');
  });
  refreshCardDetail(lang);
  updateTheme?.();
}

document.addEventListener('click', (e) => {
  const btn = e.target.closest('[data-detail]');
  if (btn) showCardDetail(btn.dataset.detail, lang);
});

$$('.lang button').forEach((b) => b.addEventListener('click', () => {
  lang = b.dataset.lang;
  rememberLang(lang);
  render();
}));

const updateTheme = setupTheme($('#theme-toggle'), () => UI[lang]);
render();
