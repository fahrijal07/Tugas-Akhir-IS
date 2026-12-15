"use client";

import { createContext, useContext } from "react";
import type { TokenPayload } from "../lib/auth";

type Session = { user: TokenPayload; logout: () => void; expire: () => void };

export const SessionContext = createContext<Session | null>(null);

export function useSession() {
  const ctx = useContext(SessionContext);
  if (!ctx) throw new Error("useSession harus dipakai di dalam CustomerShell");
  return ctx;
}
