import { createContext, useContext, useEffect, useState } from 'react';
import { onAuthStateChanged } from 'firebase/auth';
import { auth, isFirebaseConfigured } from '../firebase/firebase.js';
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
  const [loading, setLoading] = useState(Boolean(isFirebaseConfigured && auth));

  async function loadProfile(firebaseUser) {
    if (!firebaseUser) {
      setUserProfile(null);
      return null;
    }
    try {
      const profile = await fetchUserProfile(firebaseUser.uid);
      setUserProfile(profile);
      return profile;
    } catch {
      setUserProfile(null);
      return null;
    }
  }

  useEffect(() => {
    if (!isFirebaseConfigured || !auth) {
      setLoading(false);
      return;
    }

    const unsubscribe = onAuthStateChanged(auth, async (firebaseUser) => {
      setUser(firebaseUser);
      await loadProfile(firebaseUser);
      setLoading(false);
    });

    return () => unsubscribe();
  }, []);

  async function login(email, password) {
    const signedInUser = await signInWithEmail(email, password);
    await loadProfile(signedInUser);
    return signedInUser;
  }

  async function register(name, email, password) {
    const createdUser = await registerCitizen(name, email, password);
    await loadProfile(createdUser);
    return createdUser;
  }

  async function logout() {
    await signOutUser();
    setUser(null);
    setUserProfile(null);
  }

  async function updateProfileName(name) {
    if (!user) return null;
    const updatedName = await updateCitizenProfile(user.uid, { name });
    setUserProfile((prev) => ({ ...(prev || {}), name: updatedName }));
    return updatedName;
  }

  const role = userProfile?.role === 'admin' ? 'admin' : 'citizen';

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
