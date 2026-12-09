import { createContext, useContext } from 'react';

const ITFPUserContext = createContext({
  user: null,
  uid: null,
  name: '',
  email: '',
  role: null,
  active: false,
});

export function ITFPUserProvider({ user, children }) {
  const value = {
    user: user || null,
    uid: user?.uid || null,
    name: user?.name || '',
    email: user?.email || '',
    role: user?.role || null,
    active: Boolean(user?.active),
  };

  return (
    <ITFPUserContext.Provider value={value}>
      {children}
    </ITFPUserContext.Provider>
  );
}

export function useITFPUser() {
  return useContext(ITFPUserContext);
}
