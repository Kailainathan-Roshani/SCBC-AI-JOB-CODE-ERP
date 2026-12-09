import React, { createContext, useContext } from 'react';
import { AuthProvider, useAuth } from './AuthContext.jsx';
export function ITFPProvider({ children }) { return <AuthProvider>{children}</AuthProvider>; }
export const useITFP = useAuth;