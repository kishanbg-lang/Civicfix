import {
  getFirebaseAuth,
  getFirestoreDb,
  FieldValue,
} from '../config/firebaseAdmin.js';

function parseUidArg(argv) {
  for (let i = 0; i < argv.length; i++) {
    const arg = argv[i];
    if (arg === '--uid' && argv[i + 1]) {
      return argv[i + 1].trim();
    }
    if (arg.startsWith('--uid=')) {
      return arg.slice('--uid='.length).trim();
    }
  }
  const positional = argv.find((a) => !a.startsWith('-'));
  return positional ? positional.trim() : '';
}

async function main() {
  const uid = parseUidArg(process.argv.slice(2));
  if (!uid) {
    console.error(
      'ERROR: Explicit Firebase Auth UID is required.\n' +
        'Usage: node server/scripts/provisionAdmin.js --uid <FIREBASE_AUTH_UID>'
    );
    process.exitCode = 1;
    return;
  }

  const auth = getFirebaseAuth();
  const db = getFirestoreDb();

  // 1. Verify the UID exists in Firebase Authentication
  let userRecord;
  try {
    userRecord = await auth.getUser(uid);
  } catch (err) {
    console.error(`ERROR: Firebase Auth user "${uid}" not found (${err.message}).`);
    process.exitCode = 1;
    return;
  }

  // 2. Set Firebase custom claim { role: 'admin' } (preserving existing claims)
  const existingClaims = userRecord.customClaims || {};
  await auth.setCustomUserClaims(uid, {
    ...existingClaims,
    role: 'admin',
  });

  // 3. Create or update Firestore users/{uid} with role: 'admin'
  const userRef = db.collection('users').doc(uid);
  const existingSnap = await userRef.get();
  const existingData = existingSnap.exists ? existingSnap.data() : {};

  const payload = {
    uid,
    name:
      existingData.name ||
      userRecord.displayName ||
      userRecord.email?.split('@')[0] ||
      'Administrator',
    email: existingData.email || userRecord.email || '',
    role: 'admin',
    updatedAt: FieldValue.serverTimestamp(),
  };

  if (!existingSnap.exists || !existingData.createdAt) {
    payload.createdAt = FieldValue.serverTimestamp();
  }

  await userRef.set(payload, { merge: true });

  // 4. Verify readback without exposing credentials or tokens
  const updatedUser = await auth.getUser(uid);
  const updatedDoc = await userRef.get();

  console.log('Admin provisioning completed successfully:');
  console.log('- UID:', uid);
  console.log('- Custom claim role:', updatedUser.customClaims?.role);
  console.log('- Firestore users/{uid} role:', updatedDoc.data()?.role);
}

main().catch((err) => {
  console.error('Admin provisioning failed:', err.message);
  process.exitCode = 1;
});
