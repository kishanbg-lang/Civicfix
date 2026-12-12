import { createContext, useContext } from 'react';
import { isFirebaseConfigured } from '../firebase/firebaseConfig.js';

const AuthContext = createContext({
  user: null,
  loading: false,
  isFirebaseConfigured: false,
});

/**
 * Placeholder AuthProvider.
 * Will subscribe to Firebase Authentication state in the next milestone.
 */
export function AuthProvider({ children }) {
  const value = {
    user: null,
    loading: false,
    isFirebaseConfigured,
  };

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  return useContext(AuthContext);
}
