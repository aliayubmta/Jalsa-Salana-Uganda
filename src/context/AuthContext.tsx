import React, { createContext, useContext, useEffect, useState, useCallback } from 'react';
import { onAuthStateChanged, signInWithPopup, signOut, User } from 'firebase/auth';
import { auth, googleAuthProvider } from '../lib/firebase';

export interface DbAdminProfile {
  id: number;
  uid: string;
  email: string;
  displayName: string | null;
  roleSlug: string;
  isActive: boolean;
}

export interface RoleSummary {
  slug: string;
  name: string;
  description: string;
  permissions: readonly string[];
}

interface AuthContextValue {
  firebaseUser: User | null;
  dbUser: DbAdminProfile | null;
  role: RoleSummary | null;
  loading: boolean;
  authError: string | null;
  signInWithGoogle: () => Promise<void>;
  logout: () => Promise<void>;
  getToken: () => Promise<string | null>;
  refreshProfile: () => Promise<void>;
  hasPermission: (perm: string) => boolean;
}

const AuthContext = createContext<AuthContextValue | null>(null);

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [firebaseUser, setFirebaseUser] = useState<User | null>(null);
  const [dbUser, setDbUser] = useState<DbAdminProfile | null>(null);
  const [role, setRole] = useState<RoleSummary | null>(null);
  const [loading, setLoading] = useState(true);
  const [authError, setAuthError] = useState<string | null>(null);

  const fetchBackendProfile = useCallback(async (user: User) => {
    try {
      const token = await user.getIdToken();
      const res = await fetch('/api/auth/me', {
        headers: { Authorization: `Bearer ${token}` },
      });
      if (!res.ok) {
        const body = await res.json().catch(() => ({}));
        setAuthError(body.error || 'Unable to verify administrator profile.');
        setDbUser(null);
        setRole(null);
        return;
      }
      const data = await res.json();
      setDbUser(data.user);
      setRole(data.role);
      setAuthError(null);
    } catch {
      setAuthError('Network error while checking permissions.');
    }
  }, []);

  useEffect(() => {
    const unsub = onAuthStateChanged(auth, async (user) => {
      setFirebaseUser(user);
      if (user) {
        await fetchBackendProfile(user);
      } else {
        setDbUser(null);
        setRole(null);
      }
      setLoading(false);
    });
    return () => unsub();
  }, [fetchBackendProfile]);

  const signInWithGoogle = useCallback(async () => {
    setAuthError(null);
    try {
      const result = await signInWithPopup(auth, googleAuthProvider);
      await fetchBackendProfile(result.user);
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : 'Sign-in was cancelled or failed.';
      setAuthError(msg);
    }
  }, [fetchBackendProfile]);

  const logout = useCallback(async () => {
    await signOut(auth);
    setDbUser(null);
    setRole(null);
  }, []);

  const getToken = useCallback(async () => {
    if (!auth.currentUser) return null;
    return auth.currentUser.getIdToken();
  }, []);

  const refreshProfile = useCallback(async () => {
    if (auth.currentUser) {
      await fetchBackendProfile(auth.currentUser);
    }
  }, [fetchBackendProfile]);

  const hasPermission = useCallback(
    (perm: string) => {
      if (!role || !dbUser || dbUser.roleSlug === 'member') return false;
      return role.permissions.includes('*') || role.permissions.includes(perm);
    },
    [role, dbUser]
  );

  return (
    <AuthContext.Provider
      value={{
        firebaseUser,
        dbUser,
        role,
        loading,
        authError,
        signInWithGoogle,
        logout,
        getToken,
        refreshProfile,
        hasPermission,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used inside AuthProvider');
  return ctx;
}
