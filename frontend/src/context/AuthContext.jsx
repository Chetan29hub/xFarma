import React, { createContext, useState, useEffect } from 'react';

// Create the Context
export const AuthContext = createContext();

export const AuthProvider = ({ children }) => {
  const [token, setToken] = useState(null);
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);

  // Check storage on initial load
  useEffect(() => {
    const storedToken = localStorage.getItem('xfarma-token');
    const storedUser = localStorage.getItem('xfarma-user');

    if (storedToken && storedUser) {
      setToken(storedToken);
      setUser(JSON.parse(storedUser));
    }
    
    setLoading(false);
  }, []);

  // Login handler
  const login = (jwtToken, userData) => {
    localStorage.setItem('xfarma-token', jwtToken);
    localStorage.setItem('xfarma-user', JSON.stringify(userData));
    setToken(jwtToken);
    setUser(userData);
  };

  // Logout handler
  const logout = () => {
    localStorage.removeItem('xfarma-token');
    localStorage.removeItem('xfarma-user');
    setToken(null);
    setUser(null);
  };

  return (
    <AuthContext.Provider value={{ token, user, login, logout, isAuthenticated: !!token }}>
      {!loading && children}
    </AuthContext.Provider>
  );
};
