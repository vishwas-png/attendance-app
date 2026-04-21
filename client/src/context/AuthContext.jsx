// AuthContext stores WHO is logged in globally
// Any component in the app can access the logged in user from here
// without passing it as props through every component

import { createContext, useState, useContext } from 'react';

const AuthContext = createContext();

export const AuthProvider = ({ children }) => {

  // When app loads, check if user was already logged in before
  // (stored in localStorage from previous session)
  const [user, setUser] = useState(() => {
    const saved = localStorage.getItem('user');
    return saved ? JSON.parse(saved) : null;
  });

  // Called after successful login/signup
  const login = (userData) => {
    localStorage.setItem('user', JSON.stringify(userData));
    setUser(userData);
  };

  // Called when user clicks logout
  const logout = () => {
    localStorage.removeItem('user');
    setUser(null);
  };

  return (
    <AuthContext.Provider value={{ user, login, logout }}>
      {children}
    </AuthContext.Provider>
  );
};

// Custom hook — instead of writing useContext(AuthContext)
// everywhere, just write useAuth()
export const useAuth = () => useContext(AuthContext);