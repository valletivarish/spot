"use client";

import { createContext, useContext } from "react";

// The signed-in person's profile, fetched once by the Friends layout and shared by its screens.
export type MeetProfile = { photo?: string; name?: string; city?: string; state?: string; neighborhood?: string; privacy?: string; [k: string]: unknown };
const Ctx = createContext<{ profile: MeetProfile | null; loaded: boolean }>({ profile: null, loaded: false });
export const ProfileProvider = Ctx.Provider;
export const useProfile = () => useContext(Ctx);
