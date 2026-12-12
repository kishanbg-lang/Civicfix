import { createContext, useContext, useEffect, useState } from 'react';
import { onAuthStateChanged } from 'firebase/auth';
import { auth, isFirebaseConfigured } from '../firebase/firebase.js';
import api from '../services/api.js';
import {
  fetchUserProfile,
  registerCitizen,
  signInWithEmail,
  signOutUser,
  updateCitizenProfile,
} from '../services/authService.js';

const AuthContext = createContext({
  user: null,
  userProfile: null,
  role: 'citizen',
  isAdmin: false,
  loading: true,
  isFirebaseConfigured: false,
  login: async () => {},
  register: async () => {},
  logout: async () => {},
  updateProfileName: async () => {},
  refreshProfile: async () => {},
});

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [userProfile, setUserProfile] = useState(null);
  const [claimAdmin, setClaimAdmin] = useState(false);
  const [loading, setLoading] = useState(Boolean(isFirebaseConfigured && auth));

  async function loadProfile(firebaseUser) {
    if (!firebaseUser) {
      setUserProfile(null);
      setClaimAdmin(false);
      return { profile: null, hasAdminClaim: false };
    }

    let profile = null;
    let hasAdminClaim = false;

    try {
      const tokenResult = await firebaseUser.getIdTokenResult();
      hasAdminClaim =
        tokenResult?.claims?.role === 'admin' ||
        tokenResult?.claims?.admin === true;
    } catch {
      hasAdminClaim = false;
    }

    try {
      profile = await fetchUserProfile(firebaseUser.uid);
    } catch {
      profile = null;
    }

    if (!profile) {
      try {
        const token = await firebaseUser.getIdToken();
        const res = await api.get('/auth/me', {
          headers: { Authorization: `Bearer ${token}` },
        });
        if (res?.data?.user) {
          profile = res.data.user;
        }
      } catch {
        profile = null;
      }
    }

    setClaimAdmin(hasAdminClaim);
    setUserProfile(profile);
    return { profile, hasAdminClaim };
  }

  useEffect(() => {
    if (!isFirebaseConfigured || !auth) {
      setLoading(false);
      return;
    }

    let active = true;
    const unsubscribe = onAuthStateChanged(auth, async (firebaseUser) => {
      if (!active) return;
      setLoading(true);
      await loadProfile(firebaseUser);
      if (!active) return;
      setUser(firebaseUser);
      setLoading(false);
    });

    return () => {
      active = false;
      unsubscribe();
    };
  }, []);

  async function login(email, password) {
    setLoading(true);
    try {
      const signedInUser = await signInWithEmail(email, password);
      await loadProfile(signedInUser);
      setUser(signedInUser);
      return signedInUser;
    } finally {
      setLoading(false);
    }
  }

  async function register(name, email, password) {
    setLoading(true);
    try {
      const createdUser = await registerCitizen(name, email, password);
      await loadProfile(createdUser);
      setUser(createdUser);
      return createdUser;
    } finally {
      setLoading(false);
    }
  }

  async function logout() {
    await signOutUser();
    setUser(null);
    setUserProfile(null);
    setClaimAdmin(false);
  }

  async function updateProfileName(name) {
    if (!user) return null;
    const updatedName = await updateCitizenProfile(user.uid, { name });
    setUserProfile((prev) => ({ ...(prev || {}), name: updatedName }));
    return updatedName;
  }

  const role =
    claimAdmin || userProfile?.role === 'admin' ? 'admin' : 'citizen';

  const value = {
    user,
    userProfile,
    role,
    isAdmin: role === 'admin',
    loading,
    isFirebaseConfigured,
    login,
    register,
    logout,
    updateProfileName,
    refreshProfile: () => loadProfile(user),
  };

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  return useContext(AuthContext);
}
