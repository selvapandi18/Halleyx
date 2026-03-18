import { createContext, useContext, useState, useEffect, useCallback } from 'react';
import { useNavigate } from 'react-router-dom';

const AuthContext = createContext(null);

const STAFF_ROLES = ['manager', 'hr', 'finance', 'ceo', 'admin'];

export function AuthProvider({ children }) {
  const [user,    setUser]    = useState(null);
  const [token,   setToken]   = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    try {
      const storedToken = localStorage.getItem('workflow_token');
      const storedUser  = localStorage.getItem('workflow_user');
      if (storedToken && storedUser) {
        setToken(storedToken);
        setUser(JSON.parse(storedUser));
      }
    } catch {
      localStorage.removeItem('workflow_token');
      localStorage.removeItem('workflow_user');
    } finally {
      setLoading(false);
    }
  }, []);

  const login = useCallback((newToken, newUser) => {
    localStorage.setItem('workflow_token', newToken);
    localStorage.setItem('workflow_user', JSON.stringify(newUser));
    setToken(newToken);
    setUser(newUser);
  }, []);

  const logout = useCallback(() => {
    localStorage.removeItem('workflow_token');
    localStorage.removeItem('workflow_user');
    setToken(null);
    setUser(null);
    window.location.href = '/login';
  }, []);

  const isStaff = Boolean(user && STAFF_ROLES.includes(user.role));

  return (
    <AuthContext.Provider value={{ user, token, loading, login, logout, isStaff }}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used inside <AuthProvider>');
  return ctx;
}

export default AuthContext;