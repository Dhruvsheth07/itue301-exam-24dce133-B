import { createContext, useContext, useState } from 'react';

const AUTH_STORAGE_KEY = 'medislot_auth';

const EMPTY_AUTH = {
  user: null,
  token: null,
  role: null,
};

function loadInitialAuth() {
  try {
    const raw = localStorage.getItem(AUTH_STORAGE_KEY);
    if (!raw) return EMPTY_AUTH;
    const parsed = JSON.parse(raw);
    if (parsed && parsed.token && parsed.user) {
      return {
        user: parsed.user,
        token: parsed.token,
        role: parsed.role || parsed.user.role || null,
      };
    }
  } catch {
    // Ignore invalid storage data and fall back to logged-out state
  }
  return EMPTY_AUTH;
}

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [auth, setAuth] = useState(loadInitialAuth);

  /**
   * Stores authenticated user details, JWT token, and role in state and localStorage.
   * Accepts either login({ user, token, role }) or login(user, token, role).
   */
  const login = (userOrPayload, tokenArg, roleArg) => {
    let nextAuth;

    if (
      userOrPayload &&
      typeof userOrPayload === 'object' &&
      'token' in userOrPayload &&
      'user' in userOrPayload
    ) {
      const nextUser = userOrPayload.user;
      nextAuth = {
        user: nextUser,
        token: userOrPayload.token,
        role: userOrPayload.role || nextUser?.role || 'patient',
      };
    } else {
      const nextUser = userOrPayload || null;
      nextAuth = {
        user: nextUser,
        token: tokenArg || null,
        role: roleArg || nextUser?.role || 'patient',
      };
    }

    setAuth(nextAuth);

    try {
      if (nextAuth.token && nextAuth.user) {
        localStorage.setItem(AUTH_STORAGE_KEY, JSON.stringify(nextAuth));
      } else {
        localStorage.removeItem(AUTH_STORAGE_KEY);
      }
    } catch {
      // Ignore storage errors in restricted environments
    }
  };

  /**
   * Clears authentication state and removes persisted session data.
   */
  const logout = () => {
    setAuth(EMPTY_AUTH);
    try {
      localStorage.removeItem(AUTH_STORAGE_KEY);
    } catch {
      // Ignore storage errors
    }
  };

  const value = {
    user: auth.user,
    token: auth.token,
    role: auth.role,
    isAuthenticated: Boolean(auth.token && auth.user),
    login,
    logout,
  };

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
}

export default AuthContext;
