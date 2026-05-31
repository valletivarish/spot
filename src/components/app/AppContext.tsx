"use client";

import { createContext, useContext } from "react";
import type { UserDTO } from "@/lib/dto";

type Flags = Record<string, boolean>;

const Ctx = createContext<{ user: UserDTO | null; flags: Flags }>({ user: null, flags: {} });

export function AppProvider({
  user,
  flags,
  children,
}: {
  user: UserDTO | null;
  flags: Flags;
  children: React.ReactNode;
}) {
  return <Ctx.Provider value={{ user, flags }}>{children}</Ctx.Provider>;
}

export const useApp = () => useContext(Ctx);
export const useFlag = (key: string) => useContext(Ctx).flags[key] ?? false;
