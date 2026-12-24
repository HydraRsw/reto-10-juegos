import { readFileSync } from 'node:fs';
import { assertFails, assertSucceeds, initializeTestEnvironment, type RulesTestEnvironment } from '@firebase/rules-unit-testing';
import { deleteDoc, doc, getDoc, serverTimestamp, setDoc, updateDoc, writeBatch, type Firestore } from 'firebase/firestore';
import { afterAll, beforeAll, beforeEach, describe, it } from 'vitest';

let env: RulesTestEnvironment;
const as = (uid: string) => env.authenticatedContext(uid).firestore() as unknown as Firestore;
const entry = (player: string, game: string) => ({
  player, game, title: game, status: 'todo', finishedOn: '', note: '', voided: null, createdAt: serverTimestamp(),
});
const join = (uid: string, slot: string) => {
  const db = as(uid);
  const batch = writeBatch(db);
  batch.set(doc(db, 'slots', slot), { uid, name: uid });
  batch.set(doc(db, 'members', uid), { slot });
  return batch.commit();
};
const voided = (by: string) => ({ voided: { reason: 'trucos', by, at: serverTimestamp() } });

beforeAll(async () => {
  env = await initializeTestEnvironment({
    projectId: 'demo-reto',
    firestore: { rules: readFileSync('firestore.rules', 'utf8') },
  });
});
afterAll(() => env?.cleanup());
beforeEach(async () => {
  await env.clearFirestore();
  await assertSucceeds(join('ana', 'p1'));
  await assertSucceeds(join('beto', 'p2'));
});

describe('lugares', () => {
  it('no se puede tomar un lugar ocupado, uno extra ni un segundo', async () => {
    await assertFails(join('eva', 'p1'));
    await assertFails(join('eva', 'p4'));
    await assertFails(join('ana', 'p3'));
    await assertSucceeds(join('caro', 'p3'));
    await assertFails(join('eva', 'p3'));
  });
  it('quien no juega no lee nada', async () => {
    await assertFails(getDoc(doc(as('eva'), 'entries/p1-hades')));
  });
});

describe('repisa', () => {
  beforeEach(() => assertSucceeds(setDoc(doc(as('ana'), 'entries/p1-hades'), entry('p1', 'hades'))));

  it('solo el dueño agrega y edita lo suyo', async () => {
    await assertFails(setDoc(doc(as('beto'), 'entries/p1-celeste'), entry('p1', 'celeste')));
    await assertFails(updateDoc(doc(as('beto'), 'entries/p1-hades'), { status: 'playing' }));
    await assertSucceeds(updateDoc(doc(as('ana'), 'entries/p1-hades'), { status: 'playing' }));
  });
  it('rechaza un completado sin fecha de 2027', async () => {
    await assertFails(updateDoc(doc(as('ana'), 'entries/p1-hades'), { status: 'done', finishedOn: '2026-05-01' }));
    await assertFails(updateDoc(doc(as('ana'), 'entries/p1-hades'), { status: 'done' }));
  });
  it('un anulado queda bloqueado hasta que otro lo restaure', async () => {
    const ana = doc(as('ana'), 'entries/p1-hades');
    const beto = doc(as('beto'), 'entries/p1-hades');
    await assertFails(updateDoc(ana, voided('p1')));
    await assertFails(updateDoc(beto, voided('p1')));
    await assertSucceeds(updateDoc(beto, voided('p2')));
    await assertFails(updateDoc(ana, { voided: null }));
    await assertFails(updateDoc(ana, { status: 'playing' }));
    await assertFails(deleteDoc(ana));
    await assertSucceeds(updateDoc(beto, { voided: null }));
    await assertSucceeds(deleteDoc(ana));
  });
});
