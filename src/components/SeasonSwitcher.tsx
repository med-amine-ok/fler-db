import { CalendarRange, ChevronDown, Lock } from "lucide-react";
import { useLocation, useNavigate } from "react-router-dom";
import { useAccess } from "../lib/access";

/** Always shows the current season. A choice appears only with 2 or more seasons. */
export const SeasonSwitcher = () => {
  const { season, seasons, setSeason } = useAccess();
  const navigate = useNavigate();
  const { pathname } = useLocation();
  const Icon = season.status === "read_only" ? Lock : CalendarRange;

  const change = (id: number) => {
    setSeason(id);
    // An event page belongs to one season, so go back to its list.
    if (pathname.startsWith("/events/")) navigate("/events");
    if (pathname.startsWith("/teams/sponsoring/")) navigate("/teams/sponsoring");
  };

  return (
    <div
      title={season.name}
      className="relative flex items-center gap-1.5 h-10 px-3 bg-primary/10 text-primary rounded-full text-sm font-bold whitespace-nowrap focus-within:ring-2 focus-within:ring-primary"
    >
      <Icon size={16} className="shrink-0 hidden sm:block" />
      {seasons.length > 1 ? (
        <>
          <select
            aria-label="Season"
            value={season.id}
            onChange={(e) => change(Number(e.target.value))}
            className="appearance-none bg-transparent outline-none cursor-pointer pr-5 h-10 font-bold"
          >
            {seasons.map((s) => (
              <option key={s.id} value={s.id} className="text-text">
                {s.id}
                {s.status === "read_only" ? " (read-only)" : ""}
              </option>
            ))}
          </select>
          <ChevronDown size={14} className="absolute right-2.5 pointer-events-none" />
        </>
      ) : (
        <span aria-label={`Season ${season.id}`}>{season.id}</span>
      )}
    </div>
  );
};
