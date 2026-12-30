import React, { useCallback, useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { supabase } from "../lib/supabase";
import {
  Users,
  Target,
  Database as DbIcon,
  Activity,
  TrendingUp,
  ShieldCheck,
  Search,
  Download,
  Mail,
  Zap,
  RefreshCw,
  Trophy,
  History,
  KeyRound,
  ArrowUpRight,
  PieChart,
  X,
} from "lucide-react";
import { Card } from "../components/ui/Card";
import { Badge } from "../components/ui/Badge";

import { advancedMatch } from "../utils/search";
import { Modal } from "../components/ui/Modal";
import { Button } from "../components/ui/Button";
import { ErrorNote, PageState } from "../components/ui/States";
import { useLoad } from "../hooks/useLoad";
import { useAccess } from "../lib/access";
import {
  countRows,
  loadActivities,
  loadContacts,
  loadPeople,
  loadScores,
  methodLabel,
  ownerName,
  errorMessage,
  type Kind,
} from "../lib/data";
import { downloadCsv } from "../lib/export";

const loadCenter = async (seasonId: number) => {
  const today = new Date(new Date().setHours(0, 0, 0, 0)).toISOString();
  const [people, scores, actions, actionsToday, companies, logistics, signed, activities] =
    await Promise.all([
      loadPeople(seasonId),
      loadScores(seasonId),
      countRows("activities", seasonId),
      countRows("activities", seasonId, { since: today }),
      countRows("companies", seasonId),
      countRows("logistics", seasonId),
      countRows("companies", seasonId, { status: "signed" }),
      loadActivities(seasonId, 50),
    ]);
  return {
    // Blocked people stay on the board only if they have points this season.
    users: people
      .filter((p) => !p.disabled || scores.has(p.user_id))
      .map((p) => ({
        ...p,
        points: scores.get(p.user_id)?.points ?? 0,
        contacts: scores.get(p.user_id)?.contacts ?? 0,
      }))
      .sort((a, b) => b.points - a.points)
      .map((p, i) => ({ ...p, rank: i + 1 })),
    active: people.filter((p) => !p.disabled),
    actions,
    actionsToday,
    records: companies + logistics,
    signed,
    activities,
  };
};

/** Mail programs often refuse longer lists. */
const BCC_GROUP = 40;

export const SuperAdmin = () => {
  const { season } = useAccess();
  const load = useCallback(() => loadCenter(season.id), [season.id]);
  const { data, error, refreshing, reload } = useLoad(load);
  const [searchTerm, setSearchTerm] = useState("");
  const [filterTeam, setFilterTeam] = useState<string>("all");
  const [open, setOpen] = useState<"audit" | "export" | "broadcast" | null>(null);
  const [message, setMessage] = useState<{ ok: boolean; text: string }>();

  // Refresh after a change, once things have been quiet for a second.
  useEffect(() => {
    let timer: ReturnType<typeof setTimeout>;
    const channel = supabase
      .channel("ranking-live-updates")
      .on(
        "postgres_changes",
        {
          event: "*",
          schema: "public",
          table: "activities",
          filter: `season_id=eq.${season.id}`,
        },
        () => {
          clearTimeout(timer);
          timer = setTimeout(reload, 1000);
        },
      )
      .subscribe();
    return () => {
      clearTimeout(timer);
      supabase.removeChannel(channel);
    };
  }, [season.id, reload]);

  if (!data) return <PageState error={error} reload={reload} />;
  const { users } = data;
  const emails = data.active.map((u) => u.email);
  const groups = Array.from(
    { length: Math.ceil(emails.length / BCC_GROUP) },
    (_, i) => emails.slice(i * BCC_GROUP, (i + 1) * BCC_GROUP),
  );

  const show = (what: typeof open) => {
    setMessage(undefined);
    setOpen(what);
  };

  const exportMembers = () =>
    downloadCsv(`fler_members_${season.id}`, [
      ["Rank", "Name", "Email", "Team", "Score", "Contacts"],
      ...users.map((u) => [u.rank, u.full_name, u.email, u.team ?? "Unassigned", u.points, u.contacts]),
    ]);

  const exportContacts = async (kind: Kind) => {
    try {
      const rows = await loadContacts(kind, season.id);
      downloadCsv(`fler_${kind}_${season.id}`, [
        ["Name", "Type", "Event", "Status", "Method", "Contact", "Assigned To", "Notes", "Created"],
        ...rows.map((c) => [
          c.name, c.type ?? "company", c.events?.name, c.status, methodLabel(c.contact_method),
          c.contact, ownerName(c), c.notes, c.created_at.slice(0, 10),
        ]),
      ]);
      setMessage({ ok: true, text: `${rows.length} records exported.` });
    } catch (e) {
      setMessage({ ok: false, text: errorMessage(e) });
    }
  };

  const copyEmails = async () => {
    try {
      await navigator.clipboard.writeText(emails.join(", "));
      setMessage({ ok: true, text: `${emails.length} addresses copied. Paste them in Bcc.` });
    } catch {
      setMessage({ ok: false, text: "Copying was blocked by the browser." });
    }
  };

  const filteredUsers = users.filter(
    (user) =>
      advancedMatch({ name: user.full_name, email: user.email, team: user.team }, searchTerm) &&
      (filterTeam === "all" ||
        user.team === filterTeam ||
        (filterTeam !== "both" && user.team === "both")),
  );

  const sponsoringCount = users.filter((u) => u.team === "sponsoring").length;
  const logisticsCount = users.filter((u) => u.team === "logistics").length;
  const bothCount = users.filter((u) => u.team === "both").length;
  const unassignedCount =
    users.length - sponsoringCount - logisticsCount - bothCount;

  return (
    <div className="max-w-7xl mx-auto space-y-8 pb-12">
      {/* Header */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-6">
        <div>
          <div className="flex items-center gap-3 mb-2">
            <div className="p-2 bg-primary/10 rounded-xl text-primary">
              <ShieldCheck size={28} />
            </div>
            <h1 className="text-2xl md:text-4xl font-black text-text tracking-tight uppercase">
              Control Center
            </h1>
          </div>
          <p className="text-gray-500 font-medium ml-1">
            Members, scores and activity of {season.name}.
          </p>
        </div>
        <div className="flex flex-wrap gap-3">
          <button
            onClick={reload}
            disabled={refreshing}
            className="flex items-center gap-2 px-5 py-2.5 bg-white border border-gray-200 rounded-2xl hover:bg-gray-50 transition-all shadow-sm active:scale-95 disabled:opacity-50"
          >
            <RefreshCw size={18} className={refreshing ? "animate-spin" : ""} />
            <span className="font-semibold">
              {refreshing ? "Refreshing..." : "Live Sync"}
            </span>
          </button>
          <button
            onClick={() => show("export")}
            className="flex items-center gap-2 px-5 py-2.5 bg-white border border-gray-200 rounded-2xl hover:bg-gray-50 transition-all shadow-sm active:scale-95 text-gray-700"
          >
            <Download size={18} />
            <span className="font-semibold">Export</span>
          </button>
          <button
            onClick={() => show("broadcast")}
            className="flex items-center gap-2 px-5 py-2.5 bg-primary text-white rounded-2xl hover:bg-primary/90 transition-all shadow-xl shadow-primary/20 active:scale-95"
          >
            <Mail size={18} />
            <span className="font-semibold">Broadcast</span>
          </button>
        </div>
      </div>

      <ErrorNote>{error}</ErrorNote>

      {/* Stats Grid */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
        <StatCard
          icon={<Users className="text-blue-600" />}
          label="Members"
          value={data.active.length}
          trend="With access"
          color="blue"
        />
        <StatCard
          icon={<Zap className="text-purple-600" />}
          label="Contact Actions"
          value={data.actions}
          trend={`${data.actionsToday} today`}
          color="purple"
        />
        <StatCard
          icon={<DbIcon className="text-emerald-600" />}
          label="Records"
          value={data.records}
          trend="Companies + logistics"
          color="emerald"
        />
        <StatCard
          icon={<Target className="text-orange-600" />}
          label="Signed"
          value={data.signed}
          trend="Signed contracts"
          color="orange"
        />
      </div>

      <div className="grid grid-cols-1 xl:grid-cols-12 gap-8">
        {/* Leaderboard Section - 8 cols */}
        <Card className="xl:col-span-8 overflow-hidden border-none shadow-2xl bg-white/70 backdrop-blur-xl ring-1 ring-black/5">
          <div className="p-4 md:p-6 border-b border-gray-100 flex flex-col lg:flex-row lg:items-center justify-between gap-4">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 bg-primary/10 rounded-xl flex items-center justify-center text-primary">
                <Trophy size={20} />
              </div>
              <div>
                <h2 className="text-xl font-black text-text uppercase">
                  Leaderboard
                </h2>
                <p className="text-[11px] text-gray-500 font-bold uppercase tracking-widest">
                  {season.name}
                </p>
              </div>
            </div>

            <div className="flex flex-col sm:flex-row gap-3">
              <div className="relative flex-1">
                <Search
                  className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-500"
                  size={16}
                />
                <input
                  type="text"
                  aria-label="Search members"
                  placeholder="Search users by name, email..."
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                  className="pl-9 pr-9 h-11 bg-gray-100/50 border-none rounded-2xl focus:ring-2 focus:ring-primary/20 w-full sm:w-60 transition-all text-sm font-semibold"
                />
                {searchTerm && (
                  <button
                    type="button"
                    onClick={() => setSearchTerm("")}
                    className="absolute right-0 top-1/2 -translate-y-1/2 p-3.5 text-gray-500 hover:text-gray-600 transition-colors"
                    aria-label="Clear search"
                  >
                    <X size={14} />
                  </button>
                )}
              </div>
              <select
                aria-label="Filter by team"
                value={filterTeam}
                onChange={(e) => setFilterTeam(e.target.value)}
                className="px-4 h-11 w-full sm:w-auto bg-gray-100/50 border-none rounded-2xl focus:ring-2 focus:ring-primary/20 text-sm font-semibold cursor-pointer"
              >
                <option value="all">All Teams</option>
                <option value="sponsoring">Sponsoring</option>
                <option value="logistics">Logistics</option>
                <option value="both">Both Teams</option>
              </select>
            </div>
          </div>

          <div className="overflow-hidden">
            <div className="max-h-[500px] overflow-y-auto">
              <table className="w-full text-left border-collapse">
                <thead className="sticky top-0 bg-white/90 backdrop-blur-md z-20">
                  <tr className="text-gray-500 text-[11px] font-black uppercase tracking-wider border-b border-gray-50">
                    <th className="px-3 md:px-6 py-4">Rank & Identity</th>
                    <th className="px-2 md:px-8 py-4 text-center">Team</th>
                    <th className="px-2 md:px-8 py-4 text-center">Score</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-50">
                  {filteredUsers.length > 0 ? (
                    filteredUsers.map((user) => (
                      <tr
                        key={user.user_id}
                        className="hover:bg-gray-50/80 transition-all duration-300 group"
                      >
                        <td className="px-3 md:px-6 py-5">
                          <div className="flex items-center gap-2 md:gap-4">
                            <div
                              className={`w-8 h-8 shrink-0 rounded-lg flex items-center justify-center font-black text-sm ${
                                user.rank === 1
                                  ? "bg-yellow-400 text-yellow-950 shadow-lg shadow-yellow-200"
                                  : user.rank === 2
                                    ? "bg-gray-300 text-gray-900 shadow-lg shadow-gray-200"
                                    : user.rank === 3
                                      ? "bg-orange-400 text-orange-950 shadow-lg shadow-orange-200"
                                      : "bg-gray-100 text-gray-500"
                              }`}
                            >
                              {user.rank}
                            </div>
                            <div className="min-w-0">
                              <p className="font-bold text-text text-sm leading-tight break-words">
                                {user.full_name || "Anonymous"}
                              </p>
                              <p className="text-[11px] text-gray-500 font-bold mt-0.5 break-all">
                                {user.email}
                              </p>
                            </div>
                          </div>
                        </td>
                        <td className="px-2 md:px-8 py-5 text-center">
                          <Badge
                            variant="default"
                            className={
                              user.team === "sponsoring"
                                ? "bg-blue-500/10 text-blue-600 border-none px-3 font-black text-[11px]"
                                : user.team === "logistics"
                                  ? "bg-purple-500/10 text-purple-600 border-none px-3 font-black text-[11px]"
                                  : user.team === "both"
                                    ? "bg-emerald-500/10 text-emerald-600 border-none px-3 font-black text-[11px]"
                                    : "bg-gray-500/10 text-gray-500 border-none px-3 font-black text-[11px]"
                            }
                          >
                            {user.team?.toUpperCase() || "NO TEAM"}
                          </Badge>
                        </td>
                        <td className="px-2 md:px-8 py-5 text-center">
                          <div className="flex flex-col items-center">
                            <span className="text-lg font-black text-primary">
                              {user.points}
                            </span>
                            <span className="text-[11px] text-primary font-black uppercase tracking-widest">
                              Points
                            </span>
                          </div>
                        </td>
                      </tr>
                    ))
                  ) : (
                    <tr>
                      <td
                        colSpan={3}
                        className="px-6 py-12 text-center text-gray-500 font-bold uppercase tracking-widest text-xs"
                      >
                        No members found
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          </div>
        </Card>

        {/* Intelligence Panels - 4 cols */}
        <div className="xl:col-span-4 space-y-8">
          {/* Infrastructure Distribution */}
          <Card className="p-6 border-none shadow-xl bg-white space-y-6">
            <h3 className="text-lg font-black text-text flex items-center gap-2 uppercase tracking-tight">
              <PieChart className="text-blue-600" size={18} />
              Teams
            </h3>
            <div className="space-y-4">
              <TeamBar
                label="Sponsoring"
                count={sponsoringCount}
                total={users.length}
                color="bg-blue-500"
              />
              <TeamBar
                label="Logistics"
                count={logisticsCount}
                total={users.length}
                color="bg-purple-500"
              />
              <TeamBar
                label="Both Teams"
                count={bothCount}
                total={users.length}
                color="bg-emerald-500"
              />
              <TeamBar
                label="Unassigned"
                count={unassignedCount}
                total={users.length}
                color="bg-gray-400"
              />
            </div>
          </Card>

          {/* Quick Command Area */}
          <Card className="p-6 border-none shadow-xl bg-gradient-to-br from-gray-900 to-gray-800 text-white relative overflow-hidden group">
            <div className="absolute top-0 right-0 p-8 opacity-5 group-hover:opacity-10 transition-opacity">
              <History size={100} />
            </div>
            <h3 className="text-lg font-black mb-6 flex items-center gap-2 uppercase tracking-tight relative z-10">
              <TrendingUp size={20} />
              Quick Ops
            </h3>
            <div className="grid grid-cols-1 gap-3 relative z-10">
              <button
                onClick={() => show("audit")}
                className="w-full flex items-center justify-between p-3 bg-white/5 hover:bg-white/10 rounded-xl transition-all border border-white/5 group/btn"
              >
                <div className="flex items-center gap-3">
                  <History
                    className="text-primary group-hover/btn:scale-110 transition-transform"
                    size={18}
                  />
                  <span className="text-xs font-black uppercase tracking-widest text-white/80">
                    Activity Log
                  </span>
                </div>
                <ArrowUpRight size={14} className="text-white/20" />
              </button>
              <Link
                to="/access"
                className="w-full flex items-center justify-between p-3 bg-white/5 hover:bg-white/10 rounded-xl transition-all border border-white/5 group/btn"
              >
                <div className="flex items-center gap-3">
                  <KeyRound
                    className="text-orange-400 group-hover/btn:scale-110 transition-transform"
                    size={18}
                  />
                  <span className="text-xs font-black uppercase tracking-widest text-white/80">
                    Access & Seasons
                  </span>
                </div>
                <ArrowUpRight size={14} className="text-white/20" />
              </Link>
              <button
                onClick={reload}
                className="w-full flex items-center justify-between p-3 bg-white/5 hover:bg-white/10 rounded-xl transition-all border border-white/5 group/btn"
              >
                <div className="flex items-center gap-3">
                  <RefreshCw
                    className="text-emerald-400 group-hover/btn:scale-110 transition-transform"
                    size={18}
                  />
                  <span className="text-xs font-black uppercase tracking-widest text-white/80">
                    Refresh
                  </span>
                </div>
                <ArrowUpRight size={14} className="text-white/20" />
              </button>
            </div>
          </Card>
        </div>
      </div>

      {/* Audit Log Modal */}
      <Modal
        isOpen={open === "audit"}
        onClose={() => setOpen(null)}
        title="Activity Log"
        size="lg"
      >
        <div className="space-y-4 md:px-4 py-2">
          {data.activities.length > 0 ? (
            data.activities.map((a) => (
              <div
                key={a.id}
                className="flex flex-wrap gap-2 items-center justify-between p-4 bg-gray-50 rounded-2xl border border-gray-100"
              >
                <div className="flex items-center gap-4">
                  <div
                    className={`p-2 rounded-lg ${
                      a.contact_method === "call"
                        ? "bg-green-100 text-green-600"
                        : "bg-blue-100 text-blue-600"
                    }`}
                  >
                    <Activity size={16} />
                  </div>
                  <div>
                    <p className="text-sm font-black text-text uppercase italic">
                      {a.profiles?.full_name || "Former member"}
                    </p>
                    <p className="text-[11px] text-gray-500 font-bold uppercase">
                      {methodLabel(a.contact_method)} | {a.source}
                    </p>
                  </div>
                </div>
                <p className="text-[11px] font-black text-gray-500">
                  {new Date(a.created_at).toLocaleString("en-GB")}
                </p>
              </div>
            ))
          ) : (
            <p className="text-center text-gray-500 py-12 uppercase font-black text-xs tracking-widest">
              No activity yet
            </p>
          )}
        </div>
      </Modal>

      <Modal isOpen={open === "export"} onClose={() => setOpen(null)} title={`Export ${season.name}`} size="sm">
        <div className="grid gap-3">
          <Button variant="outline" onClick={exportMembers}>Members and scores</Button>
          <Button variant="outline" onClick={() => exportContacts("companies")}>Companies</Button>
          <Button variant="outline" onClick={() => exportContacts("logistics")}>Logistics</Button>
          <Message message={message} />
        </div>
      </Modal>

      <Modal isOpen={open === "broadcast"} onClose={() => setOpen(null)} title="Broadcast" size="sm">
        <div className="grid gap-3">
          <p className="text-sm text-gray-600">
            Write to the {emails.length} people with access to {season.name}. Addresses go in Bcc, so nobody sees the others.
          </p>
          <Button onClick={copyEmails}>Copy all addresses</Button>
          {groups.map((group, i) => (
            <a
              key={i}
              href={`mailto:?bcc=${encodeURIComponent(group.join(","))}&subject=${encodeURIComponent("Update from Fler")}`}
              className="text-center py-2.5 rounded-xl border-2 border-gray-200 font-medium text-gray-700 hover:border-primary hover:text-primary"
            >
              Open in mail app{groups.length > 1 ? ` (group ${i + 1} of ${groups.length})` : ""}
            </a>
          ))}
          <Message message={message} />
        </div>
      </Modal>
    </div>
  );
};

const Message = ({ message }: { message?: { ok: boolean; text: string } }) =>
  !message ? null : message.ok ? (
    <p role="status" className="text-sm text-emerald-700 font-medium">{message.text}</p>
  ) : (
    <ErrorNote>{message.text}</ErrorNote>
  );

interface StatCardProps {
  icon: React.ReactElement<{ size?: number }>;
  label: string;
  value: number;
  trend: string;
  color: string;
}

const StatCard = ({ icon, label, value, trend, color }: StatCardProps) => {
  const colorClasses: Record<string, string> = {
    blue: "bg-blue-500/5 bg-blue-50 text-blue-600 ring-blue-500/10",
    purple: "bg-purple-500/5 bg-purple-50 text-purple-600 ring-purple-500/10",
    emerald:
      "bg-emerald-500/5 bg-emerald-50 text-emerald-600 ring-emerald-500/10",
    orange: "bg-orange-500/5 bg-orange-50 text-orange-600 ring-orange-500/10",
  };

  return (
    <Card className="p-7 border-none shadow-xl hover:shadow-2xl transition-all group overflow-hidden relative ring-1 ring-black/5 hover:-translate-y-1">
      <div
        className={`absolute top-0 right-0 w-32 h-32 rounded-full -mr-12 -mt-12 transition-transform group-hover:scale-150 duration-1000 ${colorClasses[color].split(" ")[0]}`}
      ></div>
      <div className="flex items-center gap-5 relative z-10 font-black">
        <div
          className={`p-4 rounded-2xl transition-all duration-500 group-hover:rotate-12 group-hover:scale-110 shadow-lg ${colorClasses[color].split(" ").slice(1, 4).join(" ")}`}
        >
          {React.cloneElement(icon, { size: 28 })}
        </div>
        <div>
          <p className="text-[11px] font-black text-gray-500 uppercase tracking-widest leading-none mb-2">
            {label}
          </p>
          <h3 className="text-3xl font-black text-text mt-0.5 tracking-tight">
            {value}
          </h3>
        </div>
      </div>
      <div className="mt-6 flex items-center justify-between relative z-10 px-1">
        <span className="text-[11px] font-black text-gray-500 bg-gray-50 px-3 py-1 rounded-full uppercase tracking-tighter shadow-sm">
          {trend}
        </span>
      </div>
    </Card>
  );
};

const TeamBar = ({ label, count, total, color }: { label: string; count: number; total: number; color: string }) => {
  const percentage = total > 0 ? (count / total) * 100 : 0;
  return (
    <div className="space-y-2">
      <div className="flex justify-between items-end">
        <span className="text-[11px] font-black uppercase tracking-[0.15em] text-gray-500">
          {label}
        </span>
        <span className="text-xs font-black text-text">
          {count} ({Math.round(percentage)}%)
        </span>
      </div>
      <div className="w-full bg-gray-100 h-2 rounded-full overflow-hidden">
        <div
          className={`${color} h-full rounded-full transition-all duration-1000 ease-out`}
          style={{ width: `${percentage}%` }}
        />
      </div>
    </div>
  );
};
