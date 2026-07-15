import { createContext, useContext, useState, useEffect } from 'react';
import { authAPI } from '../services/api';

const AuthContext = createContext(null);

export const useAuth = () => useContext(AuthContext);

export const AuthProvider = ({ children }) => {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const token = localStorage.getItem('bogu_token');
    const savedUser = localStorage.getItem('bogu_user');
    
    if (token && savedUser) {
      try {
        setUser(JSON.parse(savedUser));
        // Verify token is still valid
        authAPI.getMe()
          .then(res => {
            setUser(res.data.data);
            localStorage.setItem('bogu_user', JSON.stringify(res.data.data));
          })
          .catch(() => {
            logout();
          })
          .finally(() => setLoading(false));
      } catch {
        logout();
        setLoading(false);
      }
    } else {
      setLoading(false);
    }
  }, []);

  const login = async (email, password) => {
    const res = await authAPI.login({ email, password });
    const { staff, token } = res.data.data;
    localStorage.setItem('bogu_token', token);
    localStorage.setItem('bogu_user', JSON.stringify(staff));
    setUser(staff);
    return staff;
  };

  const register = async (userData) => {
    const res = await authAPI.register(userData);
    const { staff, token } = res.data.data;
    localStorage.setItem('bogu_token', token);
    localStorage.setItem('bogu_user', JSON.stringify(staff));
    setUser(staff);
    return staff;
  };

  const googleLogin = async (credential) => {
    const res = await authAPI.googleAuth(credential);
    const { staff, token } = res.data.data;
    localStorage.setItem('bogu_token', token);
    localStorage.setItem('bogu_user', JSON.stringify(staff));
    setUser(staff);
    return staff;
  };

  const logout = () => {
    localStorage.removeItem('bogu_token');
    localStorage.removeItem('bogu_user');
    localStorage.removeItem('bogu_onboarding_seen');
    setUser(null);
  };

  return (
    <AuthContext.Provider value={{ user, login, register, googleLogin, logout, loading }}>
      {children}
    </AuthContext.Provider>
  );
};
