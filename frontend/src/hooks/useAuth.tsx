import React, { createContext, useContext, useState, useEffect } from 'react';
import apiClient from '../api/client';
import { User } from '../types/user';

interface AuthContextType {
  user: User | null;
  token: string | null;
  loading: boolean;
  login: (email: string) => Promise<void>;
  logout: () => void;
  isAdmin: boolean;
  isDispatcher: boolean;
  isInstructor: boolean;
  isCfi: boolean;
  isCadet: boolean;
  isMaintenance: boolean;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export const AuthProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [user, setUser] = useState<User | null>(null);
  const [token, setToken] = useState<string | null>(null);
  const [loading, setLoading] = useState<boolean>(true);

  useEffect(() => {
    const savedToken = localStorage.getItem('skynet_jwt_token');
    const savedUser = localStorage.getItem('skynet_user');

    if (savedToken && savedUser) {
      setToken(savedToken);
      setUser(JSON.parse(savedUser));
    }
    setLoading(false);
  }, []);

  const login = async (email: string) => {
    setLoading(true);
    try {
      const response = await apiClient.post('/auth/login', { email });
      const { access_token, user_id, full_name, role } = response.data;

      const userData: User = {
        id: user_id,
        full_name,
        email,
        role,
        created_at: new Date().toISOString(),
      };

      localStorage.setItem('skynet_jwt_token', access_token);
      localStorage.setItem('skynet_user', JSON.stringify(userData));

      setToken(access_token);
      setUser(userData);
    } catch (error) {
      console.error('Login failed:', error);
      throw error;
    } finally {
      setLoading(false);
    }
  };

  const logout = () => {
    localStorage.removeItem('skynet_jwt_token');
    localStorage.removeItem('skynet_user');
    setToken(null);
    setUser(null);
  };

  const role = user?.role;
  const isAdmin = role === 'ADMIN';
  const isDispatcher = role === 'DISPATCHER';
  const isInstructor = role === 'INSTRUCTOR';
  const isCfi = role === 'CFI';
  const isCadet = role === 'CADET';
  const isMaintenance = role === 'MAINTENANCE_OFFICER';

  return (
    <AuthContext.Provider
      value={{
        user,
        token,
        loading,
        login,
        logout,
        isAdmin,
        isDispatcher,
        isInstructor,
        isCfi,
        isCadet,
        isMaintenance,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
};

export const useAuth = () => {
  const context = useContext(AuthContext);
  if (context === undefined) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
};
