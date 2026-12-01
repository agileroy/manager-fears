import { test } from 'node:test';
import assert from 'node:assert/strict';
import { IDS, sanitizeActions, newAction } from '../site/js/core.js';
import {
  newId, isSessionId, isKey, metaFor, readMeta, sharePayload, readParticipant, readParticipants, aggregate, teamInsights,
  mirrorView, formatAvg, teamExport, readTeamExport,
} from '../site/js/team-core.js';

test('identifiants de séance et clés d\'animation', () => {
  assert.ok(isSessionId(newId(12)));
  assert.ok(isKey(newId(24)));
  assert.ok(!isSessionId(newId(24)));
  assert.ok(!isSessionId('ABCDEFGHIJKL'));
  assert.notEqual(newId(12), newId(12));
});

test('metaFor normalise la fiche : entre managers ou regards croisés', () => {
  assert.deepEqual(metaFor({ title: '  Codir ', mode: 'today', change: 'ignoré', manager: 'ignoré', named: 1 }),
    { title: 'Codir', kind: 'peers', mode: 'today', change: '', manager: '', named: true, closed: false });
  assert.equal(metaFor({ title: 'x', mode: 'change', change: ' Réorg ' }).change, 'Réorg');
  const mirror = metaFor({ title: 'x', kind: 'mirror', mode: 'change', change: 'Réorg', manager: ' Camille ' });
  assert.equal(mirror.kind, 'mirror');
  assert.equal(mirror.mode, 'today', 'regards croisés : pas de sujet');
  assert.equal(mirror.change, '');
  assert.equal(mirror.manager, 'Camille');
  assert.equal(readMeta(null), null);
  assert.equal(readMeta({ title: 'A', kind: 'mirror', manager: 'Lou', named: true, closed: true }).manager, 'Lou');
  assert.equal(readMeta({ title: 'A', kind: 'bizarre', manager: 'Lou' }).kind, 'peers');
  assert.equal(readMeta({ title: 'A', kind: 'bizarre', manager: 'Lou' }).manager, '');
});

test('sharePayload : prénom seulement en nominatif ; rôle et positions selon le format', () => {
  const board = { name: ' Léa ', order: [...IDS], levels: { control: 9, posture: -1 }, role: 'mirror' };
  const peers = sharePayload(board, true);
  assert.equal(peers.name, 'Léa');
  assert.equal(peers.role, 'self', 'entre managers : toujours ses propres craintes');
  assert.equal(peers.levels.control, 2);
  assert.equal(Object.keys(peers.levels).length, 10);
  assert.equal(sharePayload(board, false).name, '');
  const mirror = sharePayload(board, false, 'mirror');
  assert.equal(mirror.role, 'mirror');
  assert.equal(mirror.levels.control, 0, 'regards croisés : classement seul');
  const pattern = new RegExp(`^((${IDS.join('|')}),){9}(${IDS.join('|')})$`);
  assert.match(sharePayload({ order: [...IDS].reverse(), levels: {} }, false).order, pattern);
});

test('readParticipant rejette un classement incomplet ou en double', () => {
  assert.equal(readParticipant('u', { order: IDS.slice(1).join(','), levels: {} }), null);
  assert.equal(readParticipant('u', { order: [...IDS.slice(1), 'control'].join(','), levels: {} }), null);
  const p = readParticipant('u', { name: 'Ana', role: 'mirror', order: IDS.join(','), levels: { control: -2 }, updatedAt: 5 });
  assert.equal(p.levels.control, -2);
  assert.equal(p.levels.posture, 0);
  assert.equal(p.role, 'mirror');
  assert.equal(readParticipant('u', { order: IDS.join(',') }).role, 'self');
  const list = readParticipants({ b: { name: 'Zoé', order: IDS.join(',') }, a: { name: 'Ana', order: IDS.join(',') }, bad: { order: 'x' } });
  assert.deepEqual(list.map((x) => x.name), ['Ana', 'Zoé']);
});

test('aggregate : force moyenne, positions, craintes en hausse, top 3', () => {
  const asc = [...IDS]; // arbitration la plus forte (10), usefulness la moins (1)
  const desc = [...IDS].reverse();
  const people = [
    { order: asc, levels: { arbitration: 2, usefulness: -2 } },
    { order: desc, levels: { arbitration: -1, usefulness: 1 } },
    { order: asc, levels: { arbitration: 1, usefulness: 0 } },
  ];
  const rows = aggregate(people);
  const arb = rows.find((r) => r.id === 'arbitration');
  assert.equal(arb.avgRank, (10 + 1 + 10) / 3);
  assert.equal(arb.rising, 2, 'forte et en hausse pour deux personnes');
  assert.equal(arb.topThree, 2);
  assert.equal(arb.counts['-1'], 1);
  assert.equal(rows.find((r) => r.id === 'usefulness').rising, 1);
  assert.ok(rows[9].avgRank >= rows[0].avgRank, 'triées de la moins présente à la plus forte');
  const { top, tensions } = teamInsights(rows, people.length);
  assert.equal(top[0].id, 'arbitration');
  assert.equal(tensions[0].id, 'arbitration');
  assert.deepEqual(teamInsights(aggregate([]), 0), { top: [], tensions: [], easing: [] });
});

test('mirrorView compare le regard du manager et celui de l\'équipe', () => {
  const asc = [...IDS];
  const manager = { role: 'self', order: asc, levels: {} }; // arbitration 10, usefulness 1
  // L'équipe voit usefulness comme la plus forte, arbitration comme la moins visible.
  const team1 = { role: 'mirror', order: moveFirstLast(asc), levels: {} };
  const team2 = { role: 'mirror', order: moveFirstLast(asc), levels: {} };
  const v = mirrorView([manager, team1, team2]);
  assert.equal(v.selves, 1);
  assert.equal(v.mirrors, 2);
  assert.equal(v.rows[0].id, 'arbitration', 'rangées selon le manager');
  const arb = v.rows.find((r) => r.id === 'arbitration');
  assert.equal(arb.self, 10);
  assert.equal(arb.team, 1);
  assert.deepEqual(arb.teamRanks, [1, 1]);
  assert.equal(v.hidden[0].id, 'arbitration', 'plus forte que ce qui se voit');
  assert.equal(v.visible[0].id, 'usefulness', 'plus visible que ce qui est ressenti');
  assert.ok(v.shared.every((r) => Math.abs(r.gap) < 2));
  const onlyTeam = mirrorView([team1]);
  assert.equal(onlyTeam.rows[0].id, 'usefulness', 'sans le manager : rangées selon l\'équipe');
  assert.equal(onlyTeam.rows[0].gap, null);
  assert.deepEqual(onlyTeam.hidden, []);
});

function moveFirstLast(order) {
  return [order[9], ...order.slice(1, 9), order[0]];
}

test('formatAvg suit la langue', () => {
  assert.equal(formatAvg(7.36, 'fr'), '7,4');
});

test('fichier de séance de groupe : export puis relecture', () => {
  const meta = { title: 'Équipe A', kind: 'mirror', mode: 'today', change: '', manager: 'Camille', named: false, closed: false, createdAt: 5 };
  const people = [
    readParticipant('u1', { name: 'Léa', role: 'mirror', order: IDS.join(',') }),
    readParticipant('u2', { name: 'Camille', role: 'self', order: IDS.join(',') }),
  ];
  const file = teamExport({ meta, people, actions: [{ ...newAction('control'), what: 'Point hebdo retours clients', when: '2026-12-30' }], notes: 'Bonne séance', exportedAt: '2026-12-01' });
  assert.equal(file.participants[0].name, '', 'séance anonyme : pas de prénom dans le fichier');
  const back = readTeamExport(JSON.parse(JSON.stringify(file)), sanitizeActions);
  assert.equal(back.meta.kind, 'mirror');
  assert.equal(back.meta.manager, 'Camille');
  assert.deepEqual(back.people.map((p) => p.role), ['mirror', 'self']);
  assert.equal(back.actions[0].fear, 'control');
  assert.equal(back.notes, 'Bonne séance');
  assert.equal(back.exportedAt, '2026-12-01');
  assert.throws(() => readTeamExport({ format: 'moving-motivators-team', participants: [] }, sanitizeActions));
  const peers = readTeamExport({ ...file, kind: 'peers', participants: [{ role: 'mirror', order: IDS, levels: {} }] }, sanitizeActions);
  assert.equal(peers.people[0].role, 'self', 'entre managers : pas de regard miroir');
});
