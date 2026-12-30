import { Suspense, lazy, useCallback, useEffect, useMemo, useState } from "react";
import type { User } from "@supabase/supabase-js";
import { Loader2 } from "lucide-react";
import { supabase } from "../lib/supabase";
import { AccessContext, type Access, type Season } from "../lib/access";
import { errorMessage } from "../lib/data";
import { Auth } from "../pages/Auth";
import { PageState } from "./ui/States";
import { Button } from "./ui/Button";

const AccessPage = lazy(() =>
  import("../pages/AccessPage").then((m) => ({ default: m.AccessPage })),
);

const SEASON_KEY = "fler_season";
const RECHECK_MS = 60_000;

interface Grant {
  status: "ok" | "disabled" | "unlisted";
  user_id: string;
  role: Access["role"];
  seasons: Season[];
}

const REFUSED = {
  unlisted: (email: string) =>
    `${email} is not authorized to use Fler. Ask an admin to add this address, or sign in with another one.`,
  disabled: (email: string) =>
    `Access for ${email} has been turned off. Contact an admin if this is a mistake.`,
};

const savedSeason = () => {
  try {
    return Number(localStorage.getItem(SEASON_KEY));
  } catch {
    return 0;
  }
};

export const AccessProvider = ({ children }: { children: React.ReactNode }) => {
  // undefined = not known yet, null = signed out
  const [user, setUser] = useState<User | null | undefined>(undefined);
  const [grant, setGrant] = useState<Grant | null>(null);
  const [notice, setNotice] = useState<string>();
  const [error, setError] = useState<string>();
  const [seasonId, setSeasonId] = useState(savedSeason);
  const userId = user?.id;

  useEffect(() => {
    // Never await a Supabase call in this callback: it would block sign-in.
    const { data } = supabase.auth.onAuthStateChange((_event, session) => {
      setUser((old) =>
        session && old?.id === session.user.id ? old : (session?.user ?? null),
      );
      if (!session) setGrant(null);
    });
    return () => data.subscription.unsubscribe();
  }, []);

  const signOut = useCallback(async () => {
    // "local" always clears this browser, even if the server cannot be reached.
    await supabase.auth.signOut({ scope: "local" });
  }, []);

  const refresh = useCallback(async () => {
    const { data, error } = await supabase.rpc("my_access");
    if (error) return setError(errorMessage(error));
    setError(undefined);
    const next = data as Grant;
    if (next.status === "ok") {
      setNotice(undefined);
      // Keep the same object when nothing changed, so pages do not reload.
      setGrant((old) =>
        JSON.stringify(old) === JSON.stringify(next) ? old : next,
      );
    } else {
      const { data } = await supabase.auth.getSession();
      setNotice(REFUSED[next.status](data.session?.user.email ?? "This account"));
      await signOut();
    }
  }, [signOut]);

  // Access can change while the app is open, so check again regularly.
  useEffect(() => {
    if (!userId) return;
    const check = () => void refresh();
    const onVisible = () => document.visibilityState === "visible" && check();
    const first = setTimeout(check);
    const timer = setInterval(check, RECHECK_MS);
    document.addEventListener("visibilitychange", onVisible);
    return () => {
      clearTimeout(first);
      clearInterval(timer);
      document.removeEventListener("visibilitychange", onVisible);
    };
  }, [userId, refresh]);

  const access = useMemo<Access | null>(() => {
    if (!user || !grant) return null;
    const season =
      grant.seasons.find((s) => s.id === seasonId) ??
      grant.seasons.find((s) => s.is_default) ??
      grant.seasons[0];
    const isAdmin = grant.role === "admin";
    const canWrite = season?.status === "active";
    return {
      userId: grant.user_id,
      email: user.email ?? "",
      avatarUrl:
        user.user_metadata?.avatar_url || user.user_metadata?.picture || null,
      role: grant.role,
      isAdmin,
      isSecretary: isAdmin || grant.role === "secretary",
      seasons: grant.seasons,
      season,
      setSeason: (id) => {
        try {
          localStorage.setItem(SEASON_KEY, String(id));
        } catch {
          // Private browsing: the choice lasts until the tab closes.
        }
        setSeasonId(id);
      },
      canWrite,
      canEdit: (item) =>
        canWrite && (isAdmin || item.assigned_user_id === grant.user_id),
      refresh,
      signOut,
    };
  }, [user, grant, seasonId, refresh, signOut]);

  if (user === null) return <Auth notice={notice} />;
  if (!access)
    return error ? (
      <PageState error={error} reload={() => void refresh()} />
    ) : (
      <div className="h-screen w-full flex items-center justify-center">
        <Loader2 className="animate-spin text-primary" size={40} aria-label="Loading" />
      </div>
    );

  if (!access.season)
    return (
      <AccessContext.Provider value={access}>
        <div className="p-4 md:p-8 space-y-6 max-w-7xl mx-auto">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <p className="font-medium text-text">
              {access.isAdmin
                ? "You have no season yet. Give yourself one below, or create one."
                : "You have no season yet. Ask an admin to give you access to one."}
            </p>
            <Button variant="outline" size="sm" onClick={signOut}>Log out</Button>
          </div>
          {access.isAdmin && (
            <Suspense>
              <AccessPage />
            </Suspense>
          )}
        </div>
      </AccessContext.Provider>
    );

  return <AccessContext.Provider value={access}>{children}</AccessContext.Provider>;
};
