// Illustrations officielles des dix cartes (jeu Managers Fears de Jean-Christophe Pagès, reproduites avec son accord).

export const illustration = (id) => `img/cards/${id}.webp`;

export function icon(id) {
  return `<img class="mcard-icon mcard-ill" src="${illustration(id)}" alt="" width="360" height="360" loading="lazy" decoding="async" draggable="false">`;
}
