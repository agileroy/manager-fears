// Page « Les ateliers » : les dix cartes (détail au clic) et le thème clair / sombre.

import { FEARS, UI } from './i18n.js?v=__VERSION__';
import { $, card, setupTheme, showCardDetail } from './shared.js?v=__VERSION__';

const lang = 'fr';

$('#deck').innerHTML = Object.keys(FEARS)
  .map((id) => `<li><button type="button" class="deck-card" data-detail="${id}" aria-label="${FEARS[id][lang].name}">${card(id, lang, 'mcard--board')}</button></li>`)
  .join('');

$('#deck').addEventListener('click', (e) => {
  const btn = e.target.closest('[data-detail]');
  if (btn) showCardDetail(btn.dataset.detail, lang);
});

setupTheme($('#theme-toggle'), () => UI[lang]);
