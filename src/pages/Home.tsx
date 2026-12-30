import { useCallback } from "react";
import { Link, useNavigate } from "react-router-dom";
import {
  Calendar,
  ArrowRight,
  CheckCircle2,
  TrendingUp,
  Plus,
  Briefcase,
  Activity,
} from "lucide-react";

import { Card } from "../components/ui/Card";
import { Badge } from "../components/ui/Badge";
import { Button } from "../components/ui/Button";
import { PageState } from "../components/ui/States";
import { useLoad } from "../hooks/useLoad";
import { useAccess } from "../lib/access";
import {
  countRows,
  formatDate,
  loadActivities,
  loadEvents,
  methodLabel,
} from "../lib/data";
import { eventLook } from "../lib/events";

export const Home = () => {
  const navigate = useNavigate();
  const { season, canWrite } = useAccess();
  const load = useCallback(async () => {
    const [contactCount, signedCount, events, activities] = await Promise.all([
      countRows("companies", season.id),
      countRows("companies", season.id, { status: "signed" }),
      loadEvents(season.id),
      loadActivities(season.id, 4),
    ]);
    return {
      contactCount,
      completionRate: contactCount
        ? Math.round((signedCount / contactCount) * 100)
        : 0,
      events,
      activities,
    };
  }, [season.id]);
  const { data: stats, error, reload } = useLoad(load);

  if (!stats) return <PageState error={error} reload={reload} />;

  return (
    <div className="space-y-6 md:space-y-8 w-full max-w-7xl mx-auto px-1 md:px-0 pb-12">
      {/* Welcome Banner */}
      <div className="relative overflow-hidden rounded-3xl bg-gradient-to-r from-primary to-blue-600 p-6 md:p-8 text-white shadow-xl shadow-primary/20">
        <div className="absolute right-0 top-0 translate-x-12 -translate-y-12 w-64 h-64 bg-white/10 rounded-full blur-2xl pointer-events-none"></div>
        <div className="relative z-10 flex flex-col md:flex-row justify-between items-start md:items-center gap-6">
          <div className="space-y-2">
            <h1 className="text-2xl md:text-4xl font-extrabold tracking-tight">
              VISION & INNOVATION CLUB
            </h1>
            <p className="text-white/90 max-w-xl text-sm md:text-base leading-relaxed">
              Supercharge your event pipelines. Track sponsoring, manage
              logistics resources, and coordinate team actions in one central
              platform.
            </p>
          </div>
          <div className="flex flex-wrap gap-3 shrink-0">
            <Button
              variant="outline"
              className="bg-white/10 text-white hover:bg-white/20 border-white/20 text-xs md:text-sm font-semibold rounded-xl h-11"
              onClick={openSearch}
            >
              Search<span className="hidden md:inline">&nbsp;(Ctrl+K)</span>
            </Button>
            {canWrite && <Button
              className="bg-white text-primary hover:bg-white/90 text-xs md:text-sm font-semibold rounded-xl h-11 shadow-md shadow-black/10"
              onClick={() => navigate("/database/add")}
            >
              <Plus size={16} className="mr-1.5" /> Add Lead
            </Button>}
          </div>
        </div>
      </div>

      {/* Stats Cards Grid */}
      <section className="grid grid-cols-1 md:grid-cols-3 gap-4 md:gap-6">
        {/* Contacts KPI */}
        <Card className="p-5 md:p-6 relative overflow-hidden group border-0 shadow-lg hover:shadow-xl transition-all duration-300 rounded-2xl bg-white">
          <div className="absolute top-0 right-0 p-4 opacity-5 group-hover:opacity-10 transition-opacity">
            <Briefcase size={80} />
          </div>
          <div className="flex items-start justify-between gap-3">
            <div className="space-y-1">
              <p className="text-xs font-bold text-gray-500 uppercase tracking-wider">
                Total Contacts
              </p>
              <h3 className="text-3xl md:text-4xl font-black mt-2 text-text tracking-tighter">
                {stats.contactCount}
              </h3>
            </div>
            <div className="p-3 bg-gradient-to-br from-primary to-blue-600 text-white rounded-xl shadow-lg shadow-primary/30 flex-shrink-0">
              <Briefcase size={22} />
            </div>
          </div>
        </Card>

        {/* Target Events KPI */}
        <Card className="p-5 md:p-6 relative overflow-hidden group border-0 shadow-lg hover:shadow-xl transition-all duration-300 rounded-2xl bg-white">
          <div className="absolute top-0 right-0 p-4 opacity-5 group-hover:opacity-10 transition-opacity">
            <Calendar size={80} />
          </div>
          <div className="flex items-start justify-between gap-3">
            <div className="space-y-1">
              <p className="text-xs font-bold text-gray-500 uppercase tracking-wider">
                Target Events
              </p>
              <h3 className="text-3xl md:text-4xl font-black mt-2 text-text tracking-tighter">
                {stats.events.length}
              </h3>
              {stats.events.length > 0 && (
                <div className="flex items-center gap-1.5 mt-2.5 text-emerald-700 text-xs font-semibold">
                  <TrendingUp size={14} className="shrink-0" />{" "}
                  <span className="line-clamp-1">
                    {stats.events.slice(0, 3).map((e) => e.name).join(", ")}
                  </span>
                </div>
              )}
            </div>
            <div className="p-3 bg-gradient-to-br from-secondary to-teal-500 text-white rounded-xl shadow-lg shadow-secondary/30 flex-shrink-0">
              <Calendar size={22} />
            </div>
          </div>
        </Card>

        {/* Completion Rate KPI */}
        <Card className="p-5 md:p-6 relative overflow-hidden group border-0 shadow-lg hover:shadow-xl transition-all duration-300 rounded-2xl bg-white">
          <div className="absolute top-0 right-0 p-4 opacity-5 group-hover:opacity-10 transition-opacity">
            <CheckCircle2 size={80} />
          </div>
          <div className="flex items-start justify-between gap-3 w-full">
            <div className="space-y-1 w-full">
              <p className="text-xs font-bold text-gray-500 uppercase tracking-wider">
                Sponsor Success Rate
              </p>
              <h3 className="text-3xl md:text-4xl font-black mt-2 text-text tracking-tighter">
                {stats.completionRate}%
              </h3>
              <div className="w-full bg-gray-100 rounded-full h-2 mt-4 overflow-hidden">
                <div
                  className="bg-primary h-2 rounded-full transition-all duration-500"
                  style={{ width: `${stats.completionRate}%` }}
                ></div>
              </div>
            </div>
            <div className="p-3 bg-text text-white rounded-xl shadow-lg shadow-gray-900/20 flex-shrink-0">
              <CheckCircle2 size={22} />
            </div>
          </div>
        </Card>
      </section>

      {/* Main Grid: Checklist & Graphs */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 md:gap-8">
        {/* Column 1: Today's Tasks */}
        <section className="lg:col-span-2 space-y-6">
          <div className="flex justify-between items-center">
            <h2 className="text-xl font-bold flex items-center gap-2 text-text">
              <Calendar className="text-primary" size={20} /> Active Event
              Workspaces
            </h2>
            <Button
              variant="ghost"
              size="sm"
              onClick={() => navigate("/events")}
              className="text-xs md:text-sm"
            >
              View all workspaces <ArrowRight size={14} className="ml-1" />
            </Button>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            {stats.events.length === 0 && (
              <p className="text-sm text-gray-500">No events in {season.name} yet.</p>
            )}
            {stats.events.slice(0, 4).map((event) => {
              const { logo } = eventLook(event.name);
              return (
                <Link key={event.id} to={`/events/${event.id}/dossier`} className="block rounded-2xl">
                  <Card
                    hover
                    className="p-5 h-full flex items-center gap-4 border-0 shadow-lg hover:shadow-xl transition-all duration-300 rounded-2xl"
                  >
                    <div className="h-14 w-14 rounded-xl shrink-0 bg-gray-50 overflow-hidden flex items-center justify-center p-2 border border-gray-100">
                      {logo ? (
                        <img src={logo} alt="" className="w-full h-full object-contain" />
                      ) : (
                        <span className="font-bold text-gray-500 text-sm">
                          {event.name.substring(0, 2).toUpperCase()}
                        </span>
                      )}
                    </div>
                    <div className="flex-1 min-w-0 space-y-1">
                      <div className="flex items-center justify-between gap-2">
                        <h3 className="font-bold text-text truncate text-base">{event.name}</h3>
                        <Badge variant={event.status === "ongoing" ? "default" : "success"}>
                          {event.status ?? "planned"}
                        </Badge>
                      </div>
                      <div className="flex items-center justify-between text-xs text-gray-500">
                        <span>Workspace Dashboard</span>
                        <span className="text-primary font-semibold flex items-center gap-0.5">
                          Enter <ArrowRight size={10} />
                        </span>
                      </div>
                    </div>
                  </Card>
                </Link>
              );
            })}
          </div>
        </section>

        {/* Column 2: Recent Activity & Teams */}
        <section className="space-y-6">
          <h2 className="text-xl font-bold flex items-center gap-2 text-text">
            <Activity className="text-secondary" size={20} /> Recent Activity
          </h2>

          <Card className="p-5 md:p-6 border-0 shadow-lg rounded-2xl bg-white space-y-5">
            {stats.activities.length === 0 && (
              <p className="text-sm text-gray-500">No activity yet.</p>
            )}
            {stats.activities.map((act) => (
              <div key={act.id} className="flex gap-3">
                <div className="w-1.5 h-12 rounded-full bg-primary/20 shrink-0 flex flex-col justify-end">
                  <div className="w-1.5 h-6 rounded-full bg-primary" />
                </div>
                <div className="min-w-0">
                  <p className="text-xs font-semibold text-gray-500 uppercase tracking-wider">
                    {act.source === "company" ? "Company" : "Logistics"} •{" "}
                    {formatDate(act.created_at)}
                  </p>
                  <p className="text-sm font-semibold text-text mt-0.5 break-words">
                    <span className="text-primary font-bold">
                      {act.profiles?.full_name || "Former member"}
                    </span>{" "}
                    logged a contact ({methodLabel(act.contact_method)})
                  </p>
                </div>
              </div>
            ))}
          </Card>
        </section>
      </div>
    </div>
  );
};

const openSearch = () =>
  window.dispatchEvent(new KeyboardEvent("keydown", { ctrlKey: true, key: "k" }));
