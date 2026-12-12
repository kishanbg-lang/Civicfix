import {
  getFirebaseAuth,
  getFirestoreDb,
  FieldValue,
} from '../config/firebaseAdmin.js';

const USERS_COLLECTION = 'users';

/**
 * Resolves the authenticated user's profile and role from Firestore `users/{uid}`,
 * creating a default citizen record if one does not exist yet.
 * Never trusts role values supplied by the client request body or headers.
 */
async function resolveUserProfile(decodedToken, { getDb, serverTimestamp }) {
  const db = getDb();
  const userRef = db.collection(USERS_COLLECTION).doc(decodedToken.uid);
  const snapshot = await userRef.get();

  const claimIsAdmin =
    decodedToken.role === 'admin' || decodedToken.admin === true;

  if (snapshot.exists) {
    const data = snapshot.data();
    const role = claimIsAdmin || data.role === 'admin' ? 'admin' : 'citizen';

    return {
      uid: decodedToken.uid,
      name: data.name || decodedToken.name || 'Citizen',
      email: data.email || decodedToken.email || '',
      role,
    };
  }

  const newUser = {
    uid: decodedToken.uid,
    name: decodedToken.name || decodedToken.email?.split('@')[0] || 'Citizen',
    email: decodedToken.email || '',
    role: claimIsAdmin ? 'admin' : 'citizen',
    createdAt: serverTimestamp(),
  };

  await userRef.set(newUser);

  return {
    uid: newUser.uid,
    name: newUser.name,
    email: newUser.email,
    role: newUser.role,
  };
}

/**
 * Factory for Firebase ID token verification middleware.
 * Allows dependency injection for isolated unit/security testing.
 */
export function createVerifyAuthToken({
  getAuth = getFirebaseAuth,
  getDb = getFirestoreDb,
  serverTimestamp = () => FieldValue.serverTimestamp(),
} = {}) {
  return async function verifyAuthToken(req, res, next) {
    try {
      const authHeader = req.headers.authorization || '';
      if (!authHeader.startsWith('Bearer ')) {
        return res.status(401).json({
          error: 'Authorization header with Bearer token is required.',
        });
      }

      const idToken = authHeader.slice('Bearer '.length).trim();
      if (!idToken) {
        return res.status(401).json({
          error: 'Firebase ID token is missing.',
        });
      }

      let auth;
      try {
        auth = getAuth();
      } catch (configError) {
        return res.status(configError.statusCode || 503).json({
          error: configError.message,
        });
      }

      let decodedToken;
      try {
        decodedToken = await auth.verifyIdToken(idToken);
      } catch (verifyErr) {
        const message =
          verifyErr?.code === 'auth/id-token-expired'
            ? 'Firebase ID token has expired.'
            : 'Invalid or expired Firebase ID token.';
        return res.status(401).json({ error: message });
      }

      req.user = await resolveUserProfile(decodedToken, {
        getDb,
        serverTimestamp,
      });
      return next();
    } catch (err) {
      return next(err);
    }
  };
}

/**
 * Verifies the Firebase ID token from `Authorization: Bearer <token>`
 * and attaches `req.user` (`{ uid, name, email, role }`).
 */
export const verifyAuthToken = createVerifyAuthToken();

/**
 * Requires the authenticated user to have the `admin` role.
 * Must be used after `verifyAuthToken`.
 */
export function requireAdmin(req, res, next) {
  if (!req.user) {
    return res.status(401).json({
      error: 'Authentication is required.',
    });
  }

  if (req.user.role !== 'admin') {
    return res.status(403).json({
      error: 'Admin authorization is required for this operation.',
    });
  }

  return next();
}
