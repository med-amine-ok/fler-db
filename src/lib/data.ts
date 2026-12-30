import { supabase } from "./supabase";

export type Team = "logistics" | "sponsoring" | "both";
export type Kind = "companies" | "logistics";
export type Method = "call" | "email" | "linkedin" | "outing" | "social_media";

export interface EventRow {
  id: number;
  name: string;
  status: "planned" | "ongoing" | "finished" | null;
  event_date: string | null;
  description: string | null;
  created_at: string;
}

export interface Contact {
  id: number;
  name: string;
  status: string | null;
  contact_method: Method | null;
  assigned_user_id: string | null;
  notes: string | null;
  contact: string | null;
  event_id: number | null;
  created_at: string;
  type?: string | null;
  profiles?: { full_name: string | null } | null;
  events?: { name: string } | null;
}

export interface Person {
  user_id: string;
  full_name: string | null;
  email: string;
  team: Team | null;
  disabled: boolean;
}

export interface Score {
  user_id: string;
  points: number;
  contacts: number;
  call: number;
  email: number;
  linkedin: number;
  outing: number;
  social_media: number;
  contacted: number;
  pending: number;
  signed: number;
  rejected: number;
}

export interface ActivityRow {
  id: number;
  user_id: string;
  source: string;
  contact_method: Method | null;
  created_at: string;
  profiles?: { full_name: string | null } | null;
}

type Option = { value: string; label: string };

export const COMPANY_STATUSES: Option[] = [
  { value: "contacted", label: "Contacted" },
  { value: "pending", label: "Pending" },
  { value: "signed", label: "Signed" },
  { value: "rejected", label: "Rejected" },
];
export const LOGISTICS_STATUSES: Option[] = [
  { value: "available", label: "Available" },
  { value: "pending", label: "Pending" },
  { value: "booked", label: "Booked" },
];
export const LOGISTICS_TYPES: Option[] = [
  { value: "hotel", label: "Hotel" },
  { value: "salle", label: "Salle" },
  { value: "food", label: "Food" },
  { value: "goodies", label: "Goodies" },
  { value: "passage", label: "Passage" },
];
export const METHODS: Option[] = [
  { value: "call", label: "Call" },
  { value: "email", label: "Email" },
  { value: "linkedin", label: "LinkedIn" },
  { value: "outing", label: "Outing" },
  { value: "social_media", label: "Social Media" },
];
export const EVENT_STATUSES: Option[] = [
  { value: "planned", label: "Planned" },
  { value: "ongoing", label: "Ongoing" },
  { value: "finished", label: "Finished" },
];

export const methodLabel = (m: string | null | undefined) =>
  METHODS.find((o) => o.value === m)?.label ?? "-";

export const statusVariant = (s: string | null | undefined) =>
  s === "signed" || s === "booked"
    ? ("success" as const)
    : s === "rejected"
      ? ("error" as const)
      : !s || s === "pending"
        ? ("warning" as const)
        : ("default" as const);

/** An owner can exist without a readable profile (no longer in this season). */
export const ownerName = (c: {
  assigned_user_id: string | null;
  profiles?: { full_name: string | null } | null;
}) =>
  c.profiles?.full_name || (c.assigned_user_id ? "Former member" : "Unassigned");

export const formatDate = (d: string) =>
  new Date(d).toLocaleDateString("en-GB", {
    day: "numeric",
    month: "short",
    year: "numeric",
  });

export function errorMessage(e: unknown): string {
  const { code, message } = (e ?? {}) as { code?: string; message?: string };
  if (message && /failed to fetch|networkerror|load failed/i.test(message))
    return "Could not reach the server. Check your connection and try again.";
  if (code === "42501" && /policy|permission/i.test(message ?? ""))
    return "You do not have permission to do this, or this season is read-only.";
  if (code === "23505") return "This already exists.";
  return message || "Something went wrong. Please try again.";
}

const PAGE = 1000;

/** Reads every row. Supabase returns at most 1,000 rows per request. */
export async function fetchAll<T>(
  page: (
    from: number,
    to: number,
  ) => PromiseLike<{ data: unknown; error: unknown; count: number | null }>,
): Promise<T[]> {
  const rows: T[] = [];
  for (;;) {
    const { data, error, count } = await page(rows.length, rows.length + PAGE - 1);
    if (error) throw error;
    const batch = (data ?? []) as T[];
    rows.push(...batch);
    if (batch.length === 0 || rows.length >= (count ?? 0)) return rows;
  }
}

export async function loadEvents(seasonId: number): Promise<EventRow[]> {
  const { data, error } = await supabase
    .from("events")
    .select("*")
    .eq("season_id", seasonId)
    .order("created_at", { ascending: false });
  if (error) throw error;
  return data as EventRow[];
}

export const loadContacts = (kind: Kind, seasonId: number, eventId?: number) =>
  fetchAll<Contact>((from, to) => {
    let q = supabase
      .from(kind)
      .select("*, profiles(full_name), events(name)", { count: "exact" })
      .eq("season_id", seasonId);
    if (eventId) q = q.eq("event_id", eventId);
    return q
      .order("created_at", { ascending: false })
      .order("id", { ascending: false })
      .range(from, to);
  });

export async function loadPeople(seasonId: number): Promise<Person[]> {
  const { data, error } = await supabase.rpc("season_people", {
    p_season: seasonId,
  });
  if (error) throw error;
  return data as Person[];
}

export async function loadScores(seasonId: number): Promise<Map<string, Score>> {
  const { data, error } = await supabase
    .from("season_scores")
    .select("*")
    .eq("season_id", seasonId);
  if (error) throw error;
  return new Map((data as Score[]).map((s) => [s.user_id, s]));
}

export async function loadActivities(seasonId: number, limit: number) {
  const { data, error } = await supabase
    .from("activities")
    .select("*, profiles(full_name)")
    .eq("season_id", seasonId)
    .order("created_at", { ascending: false })
    .limit(limit);
  if (error) throw error;
  return data as ActivityRow[];
}

export async function countRows(
  table: "events" | "activities" | Kind,
  seasonId: number,
  filter?: { status?: string; since?: string; userId?: string },
): Promise<number> {
  let q = supabase
    .from(table)
    .select("*", { count: "exact", head: true })
    .eq("season_id", seasonId);
  if (filter?.status) q = q.eq("status", filter.status);
  if (filter?.since) q = q.gte("created_at", filter.since);
  if (filter?.userId) q = q.eq("user_id", filter.userId);
  const { count, error } = await q;
  if (error) throw error;
  return count ?? 0;
}
