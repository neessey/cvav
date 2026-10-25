/**
 * Script de seed Firestore pour les 109 membres à réinscrire.
 *
 * Usage :
 *   1. Place ta clé de service Firebase (serviceAccountKey.json) à côté de ce script.
 *   2. Adapte COLLECTION_NAME ci-dessous si ta collection ne s'appelle pas "members".
 *   3. node seed_reinscription.mjs
 *
 * Le script fait un `set` par ID (merge: true), donc il est rejouable sans
 * dupliquer les fiches si un membre existe déjà avec le même id.
 */
import { initializeApp, cert } from "firebase-admin/app";
import { getFirestore } from "firebase-admin/firestore";
import { readFileSync } from "fs";

const COLLECTION_NAME = "cvav_members"; // <-- à adapter si besoin

const serviceAccount = JSON.parse(readFileSync(new URL("./serviceAccountKey.json", import.meta.url)));
initializeApp({ credential: cert(serviceAccount) });
const db = getFirestore();

const members = JSON.parse(readFileSync(new URL("./cvav_reinscription_import.json", import.meta.url)));

async function run() {
  const chunks = [];
  for (let i = 0; i < members.length; i += 400) {
    chunks.push(members.slice(i, i + 400));
  }

  let total = 0;
  for (const chunk of chunks) {
    const batch = db.batch();
    for (const m of chunk) {
      const ref = db.collection(COLLECTION_NAME).doc(m.id);
      batch.set(ref, m, { merge: true });
    }
    await batch.commit();
    total += chunk.length;
    console.log(`✔ ${total}/${members.length} membres écrits`);
  }
  console.log("Terminé.");
}

run().catch((err) => {
  console.error("Erreur lors du seed:", err);
  process.exit(1);
});
