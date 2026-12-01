// Pictogrammes originaux des dix craintes (trait, couleur héritée de la carte).

const P = {
  // Utilité : une chaise vide.
  usefulness: '<path d="M15 8v32"/><path d="M15 26h18v14"/><path d="M15 26c0-2 1-3 3-3h15"/><path d="M15 8h3v15"/>',
  // Capacité : une boussole.
  capability: '<circle cx="24" cy="24" r="16"/><path d="M29.5 18.5l-3.5 9-8 2.5 3.5-9z" fill="currentColor" fill-opacity=".25"/><path d="M24 6v3M24 39v3M6 24h3M39 24h3"/>',
  // Contrôle : des flèches qui partent dans tous les sens.
  control: '<circle cx="24" cy="26" r="3" fill="currentColor" stroke="none"/><path d="M24 23V8M19 13l5-5 5 5"/><path d="M21.5 28L10 38M10 31v7h7"/><path d="M26.5 28L38 38M31 38h7v-7"/><path d="M21 25L8 20M9 26l-1-6 6-2"/>',
  // Légitimité : une bulle de parole barrée.
  legitimacy: '<path d="M9 12h30a3 3 0 0 1 3 3v15a3 3 0 0 1-3 3H22l-8 7v-7H9a3 3 0 0 1-3-3V15a3 3 0 0 1 3-3z"/><path d="M19 17l10 11M29 17L19 28"/>',
  // Maîtrise : une feuille qui s'envole hors de portée.
  mastery: '<path d="M8 14h15l5 5v21H8z"/><path d="M13 25h10M13 31h10"/><path d="M30 12l10-6M35 6h5v5"/><path d="M32 22l8-3" stroke-dasharray="2 3"/>',
  // Posture : un chronomètre (quand intervenir ?).
  posture: '<circle cx="24" cy="27" r="14"/><path d="M24 27l6-6"/><path d="M20 7h8M24 7v6"/><path d="M36 14l3-3"/>',
  // Recul : des jumelles.
  distance: '<circle cx="14" cy="31" r="8"/><circle cx="34" cy="31" r="8"/><path d="M20 26l2-12h4l2 12"/><path d="M8 27l4-12h6M40 27l-4-12h-6"/>',
  // Réputation : un œil qui observe.
  reputation: '<path d="M4 24c5-8 12-12 20-12s15 4 20 12c-5 8-12 12-20 12S9 32 4 24z"/><circle cx="24" cy="24" r="6"/><circle cx="24" cy="24" r="2" fill="currentColor" stroke="none"/>',
  // Responsabilité : un poids sur les épaules.
  accountability: '<path d="M16 16a8 8 0 0 1 16 0"/><path d="M12 16h24l4 22H8z" fill="currentColor" fill-opacity=".2"/><path d="M19 30h10"/>',
  // Arbitrage : un panneau à deux directions.
  arbitration: '<path d="M24 6v36"/><path d="M24 10h13l4 4-4 4H24"/><path d="M24 22H11l-4 4 4 4h13"/><path d="M17 42h14"/>',
};

export function icon(id) {
  return `<svg class="mcard-icon" viewBox="0 0 48 48" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${P[id] ?? ''}</svg>`;
}
