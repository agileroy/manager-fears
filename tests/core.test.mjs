import { test } from 'node:test';
import assert from 'node:assert/strict';
import {
  IDS, newSession, moveTo, moveBy, setLevel, clampLevel, analyze, sanitize, buildReport, newAction, shuffle,
  placeTop, reorderPlaced, resetRanking, rankingDone, stepsOf,
} from '../site/js/core.js';
import { FEARS, UI, LANGS } from '../site/js/i18n.js';

const name = (id) => FEARS[id].fr.name;

test('chaque crainte a son contenu complet', () => {
  assert.deepEqual(Object.keys(FEARS).sort(), [...IDS].sort());
  for (const id of IDS) {
    for (const lang of LANGS) {
      const c = FEARS[id][lang];
      assert.ok(c.name && c.fear && c.quote, `${id}/${lang}`);
      assert.ok(c.traps.length >= 2, `${id}/${lang} : au moins 2 pièges`);
      assert.ok(c.steps.length >= 2, `${id}/${lang} : au moins 2 pas de côté`);
      assert.ok(c.questions.length >= 2, `${id}/${lang} : au moins 2 questions`);
    }
    assert.ok(Number.isFinite(FEARS[id].hue));
  }
  assert.equal(new Set(IDS.map((id) => FEARS[id].fr.name)).size, 10);
});

test('interface : mêmes textes en français et en anglais, même type', () => {
  assert.deepEqual(LANGS, ['fr', 'en']);
  const fr = UI.fr;
  const en = UI.en;
  assert.deepEqual(Object.keys(en).sort(), Object.keys(fr).sort());
  for (const key of Object.keys(fr)) {
    assert.equal(typeof en[key], typeof fr[key], key);
    if (Array.isArray(fr[key])) assert.equal(en[key].length, fr[key].length, key);
  }
  for (const id of IDS) {
    for (const key of ['traps', 'steps', 'questions']) assert.equal(FEARS[id].en[key].length, FEARS[id].fr[key].length, `${id}/${key}`);
  }
  assert.equal(new Set(IDS.map((id) => FEARS[id].en.name)).size, 10);
});

test('compte rendu en anglais', () => {
  const s = newSession();
  s.levels.arbitration = 1;
  const en = buildReport(s, UI.en, (id) => FEARS[id].en.name);
  assert.match(en, /Topic: my fears today/);
  assert.match(en, /1\. Arbitration: Stronger/);
  assert.match(en, /Top 3: Arbitration, Accountability, Reputation/);
  assert.match(en, /Growing: Arbitration/);
});

test('les libellés des positions existent pour les deux sujets', () => {
  for (const lang of LANGS) {
    for (const lv of ['-2', '-1', '0', '1', '2']) {
      assert.ok(UI[lang].levelsToday[lv] && UI[lang].levelsChange[lv]);
    }
  }
});

test('moveTo et moveBy déplacent une carte sans en perdre', () => {
  const order = [...IDS];
  const a = moveTo(order, 'usefulness', 9);
  assert.equal(a[9], 'usefulness');
  assert.equal(new Set(a).size, 10);
  assert.deepEqual(order, IDS, 'pas de mutation');
  assert.equal(moveBy(a, 'usefulness', 5)[9], 'usefulness', 'borné en haut');
  assert.equal(moveBy(order, 'usefulness', -3)[0], 'usefulness', 'borné en bas');
  assert.equal(moveBy(order, 'capability', 2).indexOf('capability'), 3);
});

test('les positions sont bornées entre -2 et 2', () => {
  assert.equal(clampLevel(5), 2);
  assert.equal(clampLevel(-9), -2);
  assert.equal(clampLevel(0.6), 1);
  assert.equal(clampLevel('abc'), 0);
  assert.equal(setLevel({}, 'control', -3).control, -2);
});

test('analyze : top 3, craintes en hausse et en baisse', () => {
  const s = newSession();
  // order : index 9 = la plus forte (arbitration), 8 = accountability, 7 = reputation, 6 = distance
  s.levels = { ...s.levels, arbitration: 1, accountability: 2, distance: -1, usefulness: 2, capability: -2 };
  const { top, rising, easing } = analyze(s);
  assert.deepEqual(top.map((i) => i.id), ['arbitration', 'accountability', 'reputation'], 'la plus forte d\'abord');
  assert.deepEqual(rising.map((i) => i.id), ['accountability', 'arbitration', 'usefulness'], 'accountability : 9 × 2 = 18 > arbitration : 10 × 1');
  assert.deepEqual(easing.map((i) => i.id), ['capability', 'distance']);
});

test('sanitize accepte une séance valide et rejette le reste', () => {
  const s = newSession();
  s.name = 'Camille';
  s.actions = [{ ...newAction('control'), what: 'Laisser l\'équipe préparer la démo', when: '2026-12-15' }];
  const back = sanitize(JSON.parse(JSON.stringify(s)));
  assert.equal(back.name, 'Camille');
  assert.equal(back.actions[0].fear, 'control');
  assert.equal(back.role, 'self');
  assert.throws(() => sanitize({ format: 'moving-motivators' }));
  assert.throws(() => sanitize({ ...s, order: IDS.slice(1) }));
  assert.throws(() => sanitize({ ...s, order: [...IDS.slice(1), 'control'] }), 'doublon');
  const messy = sanitize({ ...s, levels: { control: 9 }, mode: 'x', role: 'boss', step: 12, actions: [{ fear: 'nope', when: 'demain' }] });
  assert.equal(messy.levels.control, 2);
  assert.equal(messy.mode, 'today');
  assert.equal(messy.role, 'self');
  assert.equal(messy.step, 2, 'pioche non vide : pas au-delà du classement');
  assert.equal(messy.actions[0].fear, '');
  assert.equal(messy.actions[0].when, '');
  const ranked = sanitize({ ...s, placed: undefined, pile: undefined, step: 12 });
  assert.equal(ranked.step, 4);
  assert.deepEqual(ranked.placed, IDS);
});

test('classement seul (regards croisés) : pas d\'étape 3, positions remises sur la ligne', () => {
  const s = { ...newSession(), rankOnly: true, role: 'mirror', manager: 'Camille', placed: [...IDS], pile: [], order: [...IDS], step: 3, reached: 4 };
  s.levels.control = 2;
  assert.deepEqual(stepsOf(s), [1, 2, 4]);
  assert.deepEqual(stepsOf(newSession()), [1, 2, 3, 4]);
  const back = sanitize(JSON.parse(JSON.stringify(s)));
  assert.equal(back.step, 4);
  assert.equal(back.levels.control, 0);
  assert.equal(back.manager, 'Camille');
  const report = buildReport(back, UI.fr, name);
  assert.match(report, /Regards croisés : craintes perçues chez Camille/);
  assert.match(report, /1\. Arbitrage\n/);
  assert.ok(!report.includes('En hausse'));
});

test('buildReport liste le classement de la plus forte à la moins présente', () => {
  const s = newSession();
  s.name = 'Sam';
  s.mode = 'change';
  s.change = 'équipes autonomes';
  s.levels.arbitration = 2;
  s.actions = [{ ...newAction('arbitration'), what: 'Laisser l\'équipe trancher le choix d\'outil', who: 'avec mon coach' }, newAction()];
  const fr = buildReport(s, UI.fr, name);
  assert.match(fr, /Séance de Sam/);
  assert.match(fr, /« équipes autonomes »/);
  assert.match(fr, /1\. Arbitrage : Fortement augmentée/);
  assert.match(fr, /10\. Utilité : Sans effet/);
  assert.match(fr, /Top 3 : Arbitrage, Responsabilité, Réputation/);
  assert.match(fr, /Augmentées par le changement : Arbitrage/);
  assert.match(fr, /- Laisser l'équipe trancher le choix d'outil \(Arbitrage, avec mon coach\)/);
  assert.ok(!fr.includes('- \n'), 'les actions vides sont ignorées');
});

test('la pioche : mélangée, posée carte par carte, puis classement final', () => {
  let s = newSession(() => 0);
  assert.equal(s.pile.length, 10);
  assert.deepEqual([...s.pile].sort(), [...IDS].sort());
  assert.ok(!rankingDone(s));
  const first = s.pile[0];
  s = placeTop(s, 0);
  const second = s.pile[0];
  s = placeTop(s, 0);
  assert.deepEqual(s.placed, [second, first]);
  while (s.pile.length) s = placeTop(s, s.placed.length);
  assert.ok(rankingDone(s));
  assert.deepEqual(s.order, s.placed);
  s = reorderPlaced(s, moveTo(s.placed, first, 9));
  assert.equal(s.order[9], first);
  const reset = resetRanking({ ...s, step: 4, reached: 4 });
  assert.equal(reset.pile.length, 10);
  assert.equal(reset.step, 2);
});

test('sanitize répare une pioche incohérente', () => {
  const bad = sanitize({ ...newSession(), placed: ['control'], pile: ['control', 'posture'] });
  assert.equal(bad.pile.length, 0);
  assert.equal(bad.placed.length, 10);
});

test('shuffle garde toutes les cartes', () => {
  assert.deepEqual([...shuffle(IDS)].sort(), [...IDS].sort());
});
