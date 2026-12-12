import {
  isFirebaseAdminConfigured,
  getFirebaseAdminApp,
  getFirestoreDb,
  getFirebaseAuth,
  getStorageBucket,
  FieldValue,
} from '../config/firebaseAdmin.js';

async function main() {
  if (!isFirebaseAdminConfigured()) {
    console.error(
      'SKIPPED: Firebase Admin credentials are not configured in server/.env (or server/config/serviceAccountKey.json).'
    );
    process.exitCode = 1;
    return;
  }

  const app = getFirebaseAdminApp();
  const db = getFirestoreDb();
  const auth = getFirebaseAuth();

  console.log('1. Firebase Admin initialized:', app.name);
  console.log('2. Firebase Auth instance ready:', Boolean(auth));
  try {
    const bucket = getStorageBucket();
    console.log('3. Firebase Storage bucket configured:', bucket.name || '(optional)');
  } catch {
    console.log('3. Firebase Storage: optional / not configured');
  }

  const tempDocRef = db.collection('_civicfix_healthcheck').doc(`test_${Date.now()}`);

  try {
    await tempDocRef.set({
      purpose: 'Member 2 Firestore CRUD verification',
      createdAt: FieldValue.serverTimestamp(),
      updatedAt: FieldValue.serverTimestamp(),
    });
    const createdSnap = await tempDocRef.get();
    console.log('4. Firestore CREATE & READ ok:', createdSnap.exists);

    await tempDocRef.update({
      verified: true,
      updatedAt: FieldValue.serverTimestamp(),
    });
    const updatedSnap = await tempDocRef.get();
    console.log('5. Firestore UPDATE ok:', updatedSnap.data()?.verified === true);
  } finally {
    await tempDocRef.delete();
    const deletedSnap = await tempDocRef.get();
    console.log('6. Firestore DELETE ok (exists after delete):', deletedSnap.exists);
  }
}

main().catch((err) => {
  console.error('Firebase verification failed:', err.message);
  process.exitCode = 1;
});
