import { createContext, useContext } from "react";
import type { Team } from "./data";

export interface Season {
  id: number;
  name: string;
  status: "active" | "read_only";
  is_default: boolean;
  team: Team | null;
}

export interface Access {
  userId: string;
  email: string;
  avatarUrl: string | null;
  role: "member" | "secretary" | "admin";
  isAdmin: boolean;
  isSecretary: boolean;
  seasons: Season[];
  season: Season;
  setSeason: (id: number) => void;
  /** False when the season is read-only. The database enforces the same rule. */
  canWrite: boolean;
  canEdit: (item: { assigned_user_id: string | null }) => boolean;
  refresh: () => Promise<void>;
  signOut: () => Promise<void>;
}

export const AccessContext = createContext<Access | null>(null);

export function useAccess(): Access {
  const access = useContext(AccessContext);
  if (!access) throw new Error("useAccess needs a signed-in user");
  return access;
}
