// Séances d'équipe : logique pure (identifiants, données échangées avec Firebase, vue d'équipe).
// Testée avec Node.js (tests/team-core.test.mjs). Les règles de database.rules.json appliquent
// les mêmes contraintes côté base (branche managerFears).

import { IDS, MIN_LEVEL, MAX_LEVEL, clampLevel } from './core.js?v=__VERSION__';

const ALPHABET = 'abcdefghijklmnopqrstuvwxyz0123456789';

export function newId(length = 12) {
  const bytes = new Uint8Array(length);
  globalThis.crypto.getRandomValues(bytes);
  return [...bytes].map((b) => ALPHABET[b % ALPHABET.length]).join('');
}

export const isSessionId = (v) => typeof v === 'string' && /^[a-z0-9]{12}$/.test(v);
export const isKey = (v) => typeof v === 'string' && /^[a-z0-9]{24}$/.test(v);

/**
 * Deux formats de séance :
 * - peers (« entre managers ») : chacun classe ses propres craintes, puis les situe ; vue d'équipe agrégée ;
 * - mirror (« regards croisés ») : le manager classe ses craintes, ses collaborateurs classent celles qu'ils
 *   perçoivent chez lui ; classement seul, puis comparaison des deux regards.
 */
export const KINDS = ['peers', 'mirror'];

/** Fiche d'une séance, prête à écrire (createdAt est ajouté par le magasin). */
export function metaFor({ title, kind, mode, change, manager, named }) {
  const mirror = kind === 'mirror';
  return {
    title: String(title ?? '').trim().slice(0, 80),
    kind: mirror ? 'mirror' : 'peers',
    mode: !mirror && mode === 'change' ? 'change' : 'today',
    change: !mirror && mode === 'change' ? String(change ?? '').trim().slice(0, 200) : '',
    manager: mirror ? String(manager ?? '').trim().slice(0, 50) : '',
    named: Boolean(named),
    closed: false,
  };
}

/** Lecture prudente d'une fiche venue de la base. */
export function readMeta(raw) {
  if (!raw || typeof raw !== 'object' || typeof raw.title !== 'string') return null;
  const mirror = raw.kind === 'mirror';
  return {
    title: raw.title,
    kind: mirror ? 'mirror' : 'peers',
    mode: !mirror && raw.mode === 'change' ? 'change' : 'today',
    change: !mirror && typeof raw.change === 'string' ? raw.change : '',
    manager: mirror && typeof raw.manager === 'string' ? raw.manager : '',
    named: raw.named === true,
    closed: raw.closed === true,
    createdAt: typeof raw.createdAt === 'number' ? raw.createdAt : null,
  };
}

/** Tableau partagé par un participant (updatedAt est ajouté par le magasin). */
export function sharePayload({ name, order, levels, role }, named, kind = 'peers') {
  const mirror = kind === 'mirror';
  return {
    name: named ? String(name ?? '').trim().slice(0, 50) : '',
    role: mirror && role === 'mirror' ? 'mirror' : 'self',
    order: order.join(','),
    // Regards croisés : classement seul, les positions restent sur la ligne.
    levels: Object.fromEntries(IDS.map((id) => [id, mirror ? 0 : clampLevel(levels[id] ?? 0)])),
  };
}

/** Lecture prudente d'un tableau partagé ; null s'il est incomplet. */
export function readParticipant(uid, raw) {
  if (!raw || typeof raw !== 'object' || typeof raw.order !== 'string') return null;
  const order = raw.order.split(',');
  if (order.length !== IDS.length || new Set(order).size !== IDS.length || !order.every((id) => IDS.includes(id))) return null;
  const levels = {};
  for (const id of IDS) levels[id] = clampLevel(raw.levels?.[id] ?? 0);
  return {
    uid,
    name: typeof raw.name === 'string' ? raw.name : '',
    role: raw.role === 'mirror' ? 'mirror' : 'self',
    order,
    levels,
    updatedAt: typeof raw.updatedAt === 'number' ? raw.updatedAt : 0,
  };
}

/** Liste des participants (objet de la base), triée par nom puis par date de partage. */
export function readParticipants(raw) {
  return Object.entries(raw ?? {})
    .map(([uid, value]) => readParticipant(uid, value))
    .filter(Boolean)
    .sort((a, b) => a.name.localeCompare(b.name) || a.updatedAt - b.updatedAt);
}

/**
 * Vue d'équipe (séance entre managers) : pour chaque crainte, force moyenne (1 à 10), position moyenne (-2 à 2),
 * répartition des positions, nombre de personnes pour qui elle est forte et en hausse, et nombre de personnes
 * qui l'ont dans leur top 3. Résultat trié de la moins présente à la plus forte pour le groupe.
 */
export function aggregate(participants) {
  const n = participants.length;
  const rows = IDS.map((id) => {
    const counts = Object.fromEntries(Array.from({ length: MAX_LEVEL - MIN_LEVEL + 1 }, (_, i) => [String(MIN_LEVEL + i), 0]));
    let rankSum = 0;
    let levelSum = 0;
    let rising = 0;
    let topThree = 0;
    for (const p of participants) {
      const rank = p.order.indexOf(id) + 1;
      const level = p.levels[id] ?? 0;
      rankSum += rank;
      levelSum += level;
      counts[String(level)] += 1;
      if (rank > IDS.length / 2 && level > 0) rising += 1;
      if (rank > IDS.length - 3) topThree += 1;
    }
    return {
      id,
      avgRank: n ? rankSum / n : 0,
      avgLevel: n ? levelSum / n : 0,
      counts,
      rising,
      topThree,
    };
  });
  return rows.sort((a, b) => a.avgRank - b.avgRank || a.id.localeCompare(b.id));
}

/** Ce qui ressort pour le groupe : les craintes les plus fortes, celles qui montent, celles qui s'apaisent. */
export function teamInsights(rows, size) {
  if (!size) return { top: [], tensions: [], easing: [] };
  const byRank = [...rows].sort((a, b) => b.avgRank - a.avgRank);
  const top = byRank.slice(0, 3);
  const tensions = rows.filter((r) => r.rising > 0).sort((a, b) => b.rising - a.rising || b.avgRank - a.avgRank);
  const easing = rows.filter((r) => r.avgLevel <= -0.5).sort((a, b) => a.avgLevel - b.avgLevel || b.avgRank - a.avgRank);
  return { top, tensions, easing };
}

/** Écart (en places sur 10) à partir duquel les deux regards sont considérés comme différents. */
export const GAP = 2;

/**
 * Regards croisés : pour chaque crainte, la force que lui donne le manager (moyenne s'ils sont plusieurs),
 * celle que perçoivent les collaborateurs (moyenne), l'écart et le détail des classements des collaborateurs.
 * Trié de la plus forte à la moins présente pour le manager (ou pour l'équipe, tant que le manager n'a rien partagé).
 */
export function mirrorView(participants) {
  const selves = participants.filter((p) => p.role === 'self');
  const mirrors = participants.filter((p) => p.role === 'mirror');
  const avg = (list, id) => (list.length ? list.reduce((sum, p) => sum + p.order.indexOf(id) + 1, 0) / list.length : null);
  const rows = IDS.map((id) => {
    const self = avg(selves, id);
    const team = avg(mirrors, id);
    return {
      id,
      self,
      team,
      gap: self !== null && team !== null ? self - team : null,
      teamRanks: mirrors.map((p) => p.order.indexOf(id) + 1).sort((a, b) => a - b),
    };
  });
  const key = selves.length ? 'self' : 'team';
  rows.sort((a, b) => (b[key] ?? 0) - (a[key] ?? 0) || a.id.localeCompare(b.id));
  const compared = rows.filter((r) => r.gap !== null);
  return {
    selves: selves.length,
    mirrors: mirrors.length,
    rows,
    // Plus fortes à l'intérieur que ce que l'équipe perçoit.
    hidden: compared.filter((r) => r.gap >= GAP).sort((a, b) => b.gap - a.gap),
    // Plus visibles pour l'équipe que ce que le manager ressent.
    visible: compared.filter((r) => r.gap <= -GAP).sort((a, b) => a.gap - b.gap),
    // Vues de la même façon, parmi les plus fortes.
    shared: compared.filter((r) => Math.abs(r.gap) < GAP && r.self > IDS.length / 2 && r.team > IDS.length / 2).sort((a, b) => b.self - a.self),
  };
}

/** Arrondi à une décimale pour l'affichage (« 7,4 » en français). */
export function formatAvg(value, lang) {
  return (Math.round(value * 10) / 10).toLocaleString(lang === 'en' ? 'en-GB' : 'fr-FR', { minimumFractionDigits: 1, maximumFractionDigits: 1 });
}

/* ---------- Fichier d'une séance d'équipe (.json) ---------- */

export const TEAM_FORMAT = 'managers-fears-team';

/**
 * Contenu du fichier enregistré : fiche de la séance, tableaux partagés (sans prénom en séance anonyme),
 * actions et notes du débrief d'équipe.
 */
export function teamExport({ meta, people, actions, notes, exportedAt }) {
  return {
    format: TEAM_FORMAT,
    version: 1,
    title: meta.title,
    kind: meta.kind,
    mode: meta.mode,
    change: meta.change,
    manager: meta.manager,
    named: meta.named,
    createdAt: meta.createdAt ?? null,
    exportedAt,
    participants: people.map((p) => ({ name: meta.named ? p.name : '', role: p.role, order: [...p.order], levels: { ...p.levels } })),
    actions,
    notes,
  };
}

/** Lit un fichier de séance d'équipe ; lève une erreur s'il n'en est pas un. */
export function readTeamExport(raw, sanitizeActions) {
  if (!raw || typeof raw !== 'object' || raw.format !== TEAM_FORMAT || !Array.isArray(raw.participants)) throw new Error('format');
  const meta = readMeta({ ...raw, closed: true });
  if (!meta || !meta.title) throw new Error('meta');
  const people = raw.participants.slice(0, 200).map((p, i) => readParticipant(`p${i + 1}`, {
    name: meta.named && typeof p?.name === 'string' ? p.name.slice(0, 50) : '',
    role: meta.kind === 'mirror' ? p?.role : 'self',
    order: Array.isArray(p?.order) ? p.order.join(',') : p?.order,
    levels: p?.levels,
  })).filter(Boolean);
  return {
    meta,
    people,
    actions: sanitizeActions(raw.actions),
    notes: typeof raw.notes === 'string' ? raw.notes.slice(0, 2000) : '',
    exportedAt: typeof raw.exportedAt === 'string' && /^\d{4}-\d{2}-\d{2}/.test(raw.exportedAt) ? raw.exportedAt.slice(0, 10) : null,
  };
}
