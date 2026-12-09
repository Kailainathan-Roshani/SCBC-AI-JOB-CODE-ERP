import { createContext, useContext } from 'react';

const F03UserContext = createContext({
  user: null,
  uid: null,
  name: '',
  email: '',
  role: null,
  active: false,
});

export function F03UserProvider({ user, children }) {
  const value = {
    user: user || null,
    uid: user?.uid || null,
    name: user?.name || '',
    email: user?.email || '',
    role: user?.role || null,
    active: Boolean(user?.active),
  };

  return (
    <F03UserContext.Provider value={value}>
      {children}
    </F03UserContext.Provider>
  );
}

export function useF03User() {
  return useContext(F03UserContext);
}
