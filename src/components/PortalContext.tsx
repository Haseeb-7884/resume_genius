'use client';

import { createContext, useContext } from 'react';

export interface PortalUser {
  id: string;
  name: string;
  email: string;
  tier: 'free' | 'standard' | 'premium';
  role: 'user' | 'admin';
  accessLevel: 'full' | 'medium' | 'limited';
  permissions: { templateExecutive: boolean; templateModern: boolean; buildWithProfile: boolean; pdfExport: boolean; aiAccess: boolean; atsFullInsights: boolean };
  aiCredits: { remaining: number; used: number };
}

export const PortalContext = createContext<PortalUser | null>(null);

export function usePortalUser(): PortalUser {
  const ctx = useContext(PortalContext);
  if (!ctx) throw new Error('usePortalUser must be used inside the portal layout');
  return ctx;
}