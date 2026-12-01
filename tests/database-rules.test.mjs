import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { IDS } from '../site/js/core.js';
import { metaFor, sharePayload } from '../site/js/team-core.js';
import { mergeRules } from '../scripts/merge-rules.mjs';

const file = JSON.parse(readFileSync(new URL('../database.rules.json', import.meta.url), 'utf8'));
const rules = file.rules;
const branch = rules.managerFears;

test('le fichier ne contient que la branche managerFears, tout le reste est fermé', () => {
  assert.ok(branch);
  assert.deepEqual(Object.keys(rules).sort(), ['.read', '.write', 'managerFears']);
  assert.equal(rules['.read'], false);
  assert.equal(rules['.write'], false);
  assert.ok(!JSON.stringify(branch).includes('movingMotivators'), 'aucune règle ne pointe vers la branche de Moving Motivators');
});

test('rien n\'est lisible en bloc : ni les clés, ni la liste des séances', () => {
  assert.equal(branch['.read'], undefined);
  assert.equal(branch.keys['.read'], undefined);
  assert.equal(branch.keys.$sid['.read'], undefined);
  assert.equal(branch.sessions['.read'], undefined);
  assert.equal(branch.sessions.$sid['.read'], undefined);
});

test('un participant ne lit que son classement ; l\'animateur lit tout', () => {
  const participants = branch.sessions.$sid.participants;
  assert.match(participants['.read'], /owners'\)\.child\(auth\.uid\)\.exists\(\)/);
  assert.equal(participants.$uid['.read'], 'auth != null && auth.uid === $uid');
  assert.match(participants.$uid['.write'], /auth\.uid === \$uid/);
  assert.match(participants.$uid['.write'], /meta\/closed'\)\.val\(\) === false/, 'séance fermée : plus de partage');
});

test('devenir animateur exige la clé de la séance', () => {
  const owner = branch.sessions.$sid.owners.$uid;
  assert.equal(owner['.write'], 'auth != null && auth.uid === $uid && newData.exists()');
  assert.match(owner['.validate'], /child\('keys'\)\.child\(\$sid\)\.val\(\)/);
});

test('chaque champ écrit par l\'application a sa règle de validation', () => {
  const meta = branch.sessions.$sid.meta;
  for (const field of Object.keys(metaFor({ title: 'x', kind: 'mirror', manager: 'Lou', named: true }))) {
    assert.ok(meta[field]?.['.validate'], `meta/${field}`);
  }
  assert.ok(meta.createdAt['.validate']);
  const p = branch.sessions.$sid.participants.$uid;
  for (const field of Object.keys(sharePayload({ order: IDS, levels: {} }, true, 'mirror'))) {
    assert.ok(p[field]?.['.validate'], `participants/${field}`);
  }
  assert.ok(p.updatedAt['.validate']);
  assert.equal(p.$other['.validate'], false);
  assert.equal(meta.$other['.validate'], false);
});

test('le format de séance ne change plus, et le regard miroir n\'existe qu\'en regards croisés', () => {
  const meta = branch.sessions.$sid.meta;
  assert.match(meta.kind['.validate'], /newData\.val\(\) === data\.val\(\)/);
  assert.match(branch.sessions.$sid.participants.$uid.role['.validate'], /meta\/kind'\)\.val\(\) === 'mirror'/);
});

test('les identifiants de crainte des règles sont ceux de l\'outil', () => {
  const p = branch.sessions.$sid.participants.$uid;
  for (const id of IDS) {
    assert.ok(p.order['.validate'].includes(id), `order : ${id}`);
    assert.ok(p.levels['.validate'].includes(`'${id}'`), `levels : ${id}`);
  }
});

test('les règles n\'utilisent ni ternaire ni modulo', () => {
  const text = JSON.stringify(branch);
  assert.ok(!/ \? /.test(text));
  assert.ok(!/ % /.test(text));
});

test('firebase.json et .firebaserc publient dans le projet partagé avec Moving Motivators', () => {
  const config = JSON.parse(readFileSync(new URL('../firebase.json', import.meta.url), 'utf8'));
  assert.deepEqual(config, { database: { rules: 'database.rules.json' } });
  const rc = JSON.parse(readFileSync(new URL('../.firebaserc', import.meta.url), 'utf8'));
  assert.equal(rc.projects.default, 'moving-motivators-vleroy');
});

test('fusion des règles : les deux branches, la racine fermée', () => {
  const other = { rules: { '.read': false, '.write': false, movingMotivators: { keys: {} } } };
  const merged = mergeRules([file, other]);
  assert.deepEqual(Object.keys(merged.rules).sort(), ['.read', '.write', 'managerFears', 'movingMotivators']);
  assert.deepEqual(merged.rules.managerFears, branch);
  // Une copie de notre branche dans l'autre fichier est ignorée : la nôtre fait foi.
  const stale = { rules: { ...other.rules, managerFears: { old: true } } };
  assert.deepEqual(mergeRules([file, stale]).rules.managerFears, branch);
  assert.throws(() => mergeRules([file, { rules: { '.read': true, '.write': false } }]), /racine/);
  assert.throws(() => mergeRules([file, other, other]), /deux fichiers/);
  assert.throws(() => mergeRules([file, {}]), /rules/);
});
