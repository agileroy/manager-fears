// Logique métier pure (aucun accès au DOM) : séance, classement, positions, analyse et compte rendu.
// Testée avec Node.js (tests/core.test.mjs).

export const IDS = ['usefulness', 'capability', 'control', 'legitimacy', 'mastery', 'posture', 'distance', 'reputation', 'accountability', 'arbitration'];
export const MIN_LEVEL = -2;
export const MAX_LEVEL = 2;
export const MODES = ['today', 'change'];
/** Regard porté sur les cartes : ses propres craintes, ou celles perçues chez son manager (séance « regards croisés »). */
export const ROLES = ['self', 'mirror'];
export const FORMAT = 'managers-fears';
export const VERSION = 1;

const MAX_TEXT = 2000;

/** Mélange de Fisher-Yates (nouvelle copie). `random` est injectable pour les tests. */
export function shuffle(list, random = Math.random) {
  const out = [...list];
  for (let i = out.length - 1; i > 0; i -= 1) {
    const j = Math.floor(random() * (i + 1));
    [out[i], out[j]] = [out[j], out[i]];
  }
  return out;
}

export function newSession(random = Math.random) {
  return {
    format: FORMAT,
    version: VERSION,
    name: '',
    mode: 'today',
    change: '',
    // Séance « regards croisés » : rôle de la personne (ses craintes ou celles perçues chez le manager),
    // prénom du manager observé, et classement seul (pas d'étape « Situer »).
    role: 'self',
    manager: '',
    rankOnly: false,
    // Classement en cours : cartes posées (de la moins présente à la plus forte) et pioche mélangée.
    placed: [],
    pile: shuffle(IDS, random),
    order: [...IDS], // classement final, index 0 = la moins présente ; à jour quand la pioche est vide
    levels: Object.fromEntries(IDS.map((id) => [id, 0])),
    actions: [],
    notes: '',
    step: 1,
    reached: 1,
    date: null,
  };
}

/** Vrai quand toutes les cartes sont posées. */
export const rankingDone = (session) => session.pile.length === 0;

/** Étapes du parcours : sans l'étape 3 (« Situer ») quand la séance ne demande que le classement. */
export const stepsOf = (session) => (session.rankOnly ? [1, 2, 4] : [1, 2, 3, 4]);

/** Pose la carte du dessus de la pioche à l'index donné du tableau. */
export function placeTop(session, index) {
  if (!session.pile.length) return session;
  const [top, ...pile] = session.pile;
  const placed = session.placed.slice();
  placed.splice(Math.max(0, Math.min(placed.length, index)), 0, top);
  return { ...session, placed, pile, order: pile.length ? session.order : placed };
}

/** Remplace l'ordre des cartes posées (réorganisation dans le tableau). */
export function reorderPlaced(session, placed) {
  return { ...session, placed, order: session.pile.length ? session.order : placed };
}

/** Remet toutes les cartes dans la pioche, mélangée. */
export function resetRanking(session, random = Math.random) {
  return { ...session, placed: [], pile: shuffle(IDS, random), reached: Math.min(session.reached, 2), step: Math.min(session.step, 2) };
}

/** Déplace une carte à un index donné (borné) et renvoie un nouveau classement. */
export function moveTo(order, id, index) {
  const from = order.indexOf(id);
  if (from === -1) return order.slice();
  const target = Math.max(0, Math.min(order.length - 1, index));
  const next = order.slice();
  next.splice(from, 1);
  next.splice(target, 0, id);
  return next;
}

/** Déplace une carte de delta positions (positif = plus forte). */
export function moveBy(order, id, delta) {
  return moveTo(order, id, order.indexOf(id) + delta);
}

export function clampLevel(level) {
  const n = Math.round(Number(level));
  if (!Number.isFinite(n)) return 0;
  return Math.max(MIN_LEVEL, Math.min(MAX_LEVEL, n));
}

export function setLevel(levels, id, level) {
  return { ...levels, [id]: clampLevel(level) };
}

/** Force d'une crainte : 1 (la moins présente) à 10 (la plus forte). */
export function strength(order, id) {
  return order.indexOf(id) + 1;
}

/**
 * Lit le tableau :
 * - top : les trois craintes les plus fortes, la plus forte d'abord (le « top 3 ») ;
 * - rising : craintes qui montent (ces derniers temps, ou sous l'effet du changement), les plus lourdes d'abord ;
 * - easing : craintes qui s'apaisent, les plus nettes d'abord.
 */
export function analyze(session) {
  const { order, levels } = session;
  const items = order.map((id, index) => ({ id, rank: index + 1, level: levels[id] ?? 0 }));
  const top = items.slice(-3).reverse();
  const rising = items
    .filter((i) => i.level > 0)
    .sort((a, b) => (b.rank * b.level) - (a.rank * a.level) || b.rank - a.rank);
  const easing = items.filter((i) => i.level < 0).sort((a, b) => a.level - b.level || b.rank - a.rank);
  return { top, rising, easing };
}

export function newAction(fear = '') {
  return { id: `a${Date.now().toString(36)}${Math.random().toString(36).slice(2, 6)}`, what: '', fear, who: '', when: '' };
}

function text(value, max = MAX_TEXT) {
  return typeof value === 'string' ? value.slice(0, max) : '';
}

/** Actions lues depuis un fichier ou le stockage local, nettoyées. */
export function sanitizeActions(list) {
  return Array.isArray(list)
    ? list.slice(0, 50).filter((a) => a && typeof a === 'object').map((a) => ({
      id: text(a.id, 40) || newAction().id,
      what: text(a.what, 500),
      fear: IDS.includes(a.fear) ? a.fear : '',
      who: text(a.who, 120),
      when: /^\d{4}-\d{2}-\d{2}$/.test(a.when) ? a.when : '',
    }))
    : [];
}

/** Valide et normalise une séance lue depuis un fichier ou le stockage local. Lève une erreur si invalide. */
export function sanitize(raw) {
  if (!raw || typeof raw !== 'object' || raw.format !== FORMAT) throw new Error('format');
  const base = newSession();
  const order = Array.isArray(raw.order) ? raw.order.filter((id) => IDS.includes(id)) : [];
  if (order.length !== IDS.length || new Set(order).size !== IDS.length) throw new Error('order');
  const levels = {};
  for (const id of IDS) levels[id] = clampLevel(raw.levels?.[id] ?? 0);
  const actions = sanitizeActions(raw.actions);
  let placed = Array.isArray(raw.placed) ? raw.placed.filter((id) => IDS.includes(id)) : null;
  let pile = Array.isArray(raw.pile) ? raw.pile.filter((id) => IDS.includes(id)) : null;
  const all = placed && pile ? [...placed, ...pile] : [];
  if (!placed || !pile || all.length !== IDS.length || new Set(all).size !== IDS.length) {
    placed = order.slice();
    pile = [];
  }
  if (!pile.length) placed = placed.length === IDS.length ? placed : order.slice();
  const maxStep = pile.length ? 2 : 4;
  const step = Math.max(1, Math.min(maxStep, Math.round(Number(raw.step)) || 1));
  const reached = Math.max(step, Math.min(maxStep, Math.round(Number(raw.reached)) || 1));
  const rankOnly = raw.rankOnly === true;
  return {
    ...base,
    name: text(raw.name, 80),
    mode: MODES.includes(raw.mode) ? raw.mode : 'today',
    change: text(raw.change, 200),
    role: ROLES.includes(raw.role) ? raw.role : 'self',
    manager: text(raw.manager, 50),
    rankOnly,
    placed,
    pile,
    order: pile.length ? order : placed,
    levels: rankOnly ? Object.fromEntries(IDS.map((id) => [id, 0])) : levels,
    actions,
    notes: text(raw.notes),
    step: rankOnly && step === 3 ? 4 : step,
    reached,
    date: typeof raw.date === 'string' && /^\d{4}-\d{2}-\d{2}/.test(raw.date) ? raw.date.slice(0, 10) : null,
  };
}

/**
 * Compte rendu texte de la séance.
 * @param {object} session
 * @param {object} t textes de l'interface (UI[lang])
 * @param {(id: string) => string} nameOf nom d'une crainte dans la langue choisie
 */
export function buildReport(session, t, nameOf) {
  const levelLabels = session.mode === 'change' ? t.levelsChange : t.levelsToday;
  const { top, rising, easing } = analyze(session);
  const list = (items) => (items.length ? items.map((i) => nameOf(i.id)).join(', ') : t.reportNone);
  const colon = t.htmlLang === 'en' ? ':' : ' :';
  const lines = [t.reportTitle];
  if (session.name) lines.push(t.reportFor(session.name));
  if (session.date) lines.push(t.reportDate(session.date));
  if (session.role === 'mirror') lines.push(t.reportMirror(session.manager.trim()));
  else if (!session.rankOnly) lines.push(session.mode === 'change' ? t.reportModeChange(session.change.trim()) : t.reportModeToday);
  lines.push('', `${session.rankOnly ? t.reportRankingOnly : t.reportRanking}${colon}`);
  [...session.order].reverse().forEach((id, i) => {
    lines.push(`${i + 1}. ${nameOf(id)}${session.rankOnly ? '' : `${colon} ${levelLabels[String(session.levels[id] ?? 0)]}`}`);
  });
  lines.push('', `${t.reportTop}${colon} ${list(top)}`);
  if (!session.rankOnly) {
    lines.push(`${session.mode === 'change' ? t.reportRisingChange : t.reportRising}${colon} ${list(rising)}`);
    lines.push(`${session.mode === 'change' ? t.reportEasingChange : t.reportEasing}${colon} ${list(easing)}`);
  }
  const actions = session.actions.filter((a) => a.what.trim());
  lines.push('', `${t.reportActions}${colon}${actions.length ? '' : ` ${t.reportNone}`}`);
  for (const a of actions) {
    const meta = [a.fear ? nameOf(a.fear) : '', a.who.trim(), a.when].filter(Boolean).join(', ');
    lines.push(`- ${a.what.trim()}${meta ? ` (${meta})` : ''}`);
  }
  if (session.notes.trim()) lines.push('', `${t.reportNotes}${colon}`, session.notes.trim());
  return lines.join('\n');
}
