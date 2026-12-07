"use client";

import { SessionProvider } from "next-auth/react";
import type { Session } from "next-auth";
import type { ReactNode } from "react";

interface AuthProviderProps {
  session: Session | null;
  children: ReactNode;
}

export function AuthProvider({ session, children }: AuthProviderProps) {
  return <SessionProvider session={session}>{children}</SessionProvider>;
}
