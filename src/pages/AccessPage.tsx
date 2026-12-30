import { useCallback, useState } from 'react';
import { CalendarRange, Copy, Edit2, History, KeyRound, Loader2, Lock, Plus, Search, Users } from 'lucide-react';
import { clsx } from 'clsx';
import { supabase } from '../lib/supabase';
import { useAccess, type Season } from '../lib/access';
import { errorMessage, fetchAll, loadContacts, loadPeople, ownerName, type Kind, type Team } from '../lib/data';
import { advancedMatch } from '../utils/search';
import { useLoad } from '../hooks/useLoad';
import { Badge } from '../components/ui/Badge';
import { Button } from '../components/ui/Button';
import { Card } from '../components/ui/Card';
import { Input } from '../components/ui/Input';
import { Modal } from '../components/ui/Modal';
import { ErrorNote, PageState } from '../components/ui/States';

type Role = 'member' | 'secretary' | 'admin';
type SeasonRow = Omit<Season, 'team'>;

interface Member {
  id: string;
  email: string;
  user_id: string | null;
  role: Role;
  disabled: boolean;
  name: string | null;
  seasons: { id: number; team: Team | null }[];
}

interface LogRow {
  id: number;
  at: string;
  actor: string | null;
  action: string;
  target: string;
  details: Record<string, unknown>;
}

const selectClass = 'w-full h-11 px-3 rounded-xl border border-gray-200 bg-white text-sm focus:border-primary outline-none';
const EMAIL = /^[^@\s]+@[^@\s]+\.[^@\s]+$/;

const loadAccess = async () => {
  const [seasons, members, grants, profiles, log] = await Promise.all([
    supabase.from('seasons').select('*').order('id', { ascending: false }),
    fetchAll<Omit<Member, 'name' | 'seasons'>>((a, b) =>
      supabase.from('members').select('*', { count: 'exact' }).order('email').range(a, b)),
    fetchAll<{ member_id: string; season_id: number; team: Team | null }>((a, b) =>
      supabase.from('member_seasons').select('*', { count: 'exact' }).order('member_id').order('season_id').range(a, b)),
    fetchAll<{ id: string; full_name: string | null }>((a, b) =>
      supabase.from('profiles').select('id, full_name', { count: 'exact' }).order('id').range(a, b)),
    supabase.from('access_log').select('*').order('id', { ascending: false }).limit(200),
  ]);
  if (seasons.error) throw seasons.error;
  if (log.error) throw log.error;
  const names = new Map(profiles.map((p) => [p.id, p.full_name]));
  return {
    seasons: seasons.data as SeasonRow[],
    log: log.data as LogRow[],
    members: members.map<Member>((m) => ({
      ...m,
      name: (m.user_id && names.get(m.user_id)) || null,
      seasons: grants
        .filter((g) => g.member_id === m.id)
        .map((g) => ({ id: g.season_id, team: g.team }))
        .sort((a, b) => b.id - a.id),
    })),
  };
};

const saveMember = (m: Pick<Member, 'email' | 'role' | 'disabled' | 'seasons'> & { id?: string }) =>
  supabase.rpc('save_member', {
    p_id: m.id ?? null,
    p_email: m.email,
    p_role: m.role,
    p_disabled: m.disabled,
    p_seasons: m.seasons,
  });

const TABS = [
  { id: 'people', label: 'People', icon: Users },
  { id: 'seasons', label: 'Seasons', icon: CalendarRange },
  { id: 'copy', label: 'Copy contacts', icon: Copy },
  { id: 'history', label: 'History', icon: History },
] as const;

/** Admin only. Every action is checked again by the database. */
export const AccessPage = () => {
  const { refresh } = useAccess();
  const { data, error, reload } = useLoad(loadAccess);
  const [tab, setTab] = useState<(typeof TABS)[number]['id']>('people');

  const changed = useCallback(() => {
    reload();
    // The admin's own seasons may have changed too.
    void refresh();
  }, [reload, refresh]);

  if (!data) return <PageState error={error} reload={reload} />;

  return (
    <div className="max-w-7xl mx-auto space-y-6 pb-12">
      <div className="flex items-center gap-3">
        <div className="p-2 bg-primary/10 rounded-xl text-primary shrink-0"><KeyRound size={28} /></div>
        <div>
          <h1 className="text-2xl md:text-4xl font-black text-text tracking-tight">Access & Seasons</h1>
          <p className="text-sm text-gray-500">Decide who can sign in, and which seasons they see.</p>
        </div>
      </div>

      <div className="grid grid-cols-2 sm:flex gap-1 p-1.5 bg-gray-200/60 rounded-xl">
        {TABS.map(({ id, label, icon: Icon }) => (
          <button
            key={id}
            aria-pressed={tab === id}
            onClick={() => setTab(id)}
            className={clsx(
              'flex-1 min-h-11 px-3 rounded-lg text-sm font-semibold flex items-center justify-center gap-2 transition-all',
              tab === id ? 'bg-white text-text shadow-sm' : 'text-gray-600 hover:text-text'
            )}
          >
            <Icon size={16} className="shrink-0" /> {label}
          </button>
        ))}
      </div>

      <ErrorNote>{error}</ErrorNote>
      {tab === 'people' && <People members={data.members} seasons={data.seasons} onChanged={changed} />}
      {tab === 'seasons' && <Seasons seasons={data.seasons} members={data.members} onChanged={changed} />}
      {tab === 'copy' && <CopyContacts />}
      {tab === 'history' && <AccessHistory log={data.log} />}
    </div>
  );
};

/* ── People ── */

const People = ({ members, seasons, onChanged }: { members: Member[]; seasons: SeasonRow[]; onChanged: () => void }) => {
  const [search, setSearch] = useState('');
  const [status, setStatus] = useState('all');
  const [seasonFilter, setSeasonFilter] = useState('all');
  const [selected, setSelected] = useState<string[]>([]);
  const [grantSeason, setGrantSeason] = useState('');
  const [editing, setEditing] = useState<Member | 'new' | null>(null);
  const [busy, setBusy] = useState<string | null>(null);
  const [message, setMessage] = useState<{ ok: boolean; text: string }>();

  const shown = members.filter(
    (m) =>
      advancedMatch({ name: m.name, email: m.email, role: m.role }, search) &&
      (status === 'all' || (status === 'disabled' ? m.disabled : status === 'waiting' ? !m.user_id && !m.disabled : !m.disabled)) &&
      (seasonFilter === 'all' || m.seasons.some((s) => String(s.id) === seasonFilter))
  );
  const selectedShown = shown.filter((m) => selected.includes(m.id)).map((m) => m.id);
  const allSelected = shown.length > 0 && selectedShown.length === shown.length;

  const toggleAccess = async (m: Member) => {
    setBusy(m.id);
    setMessage(undefined);
    const { error } = await saveMember({ ...m, disabled: !m.disabled });
    setBusy(null);
    if (error) return setMessage({ ok: false, text: errorMessage(error) });
    setMessage({ ok: true, text: `${m.name || m.email} ${m.disabled ? 'can sign in again' : 'no longer has access'}.` });
    onChanged();
  };

  const grant = async () => {
    setBusy('grant');
    setMessage(undefined);
    const { data, error } = await supabase.rpc('grant_season', { p_ids: selectedShown, p_season: Number(grantSeason) });
    setBusy(null);
    if (error) return setMessage({ ok: false, text: errorMessage(error) });
    setMessage({ ok: true, text: `${data} people were given ${grantSeason}.` });
    setSelected([]);
    onChanged();
  };

  return (
    <Card className="p-4 md:p-6 space-y-4 border-0 shadow-lg">
      <div className="grid grid-cols-2 lg:flex gap-2 md:gap-3">
        <div className="relative col-span-2 flex-1">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-500" size={16} />
          <input aria-label="Search people" placeholder="Search name or email..." value={search} onChange={(e) => setSearch(e.target.value)} className={clsx(selectClass, 'pl-9')} />
        </div>
        <select aria-label="Filter by status" value={status} onChange={(e) => setStatus(e.target.value)} className={clsx(selectClass, 'lg:w-44')}>
          <option value="all">Everyone</option>
          <option value="active">With access</option>
          <option value="waiting">Never signed in</option>
          <option value="disabled">Disabled</option>
        </select>
        <select aria-label="Filter by season" value={seasonFilter} onChange={(e) => setSeasonFilter(e.target.value)} className={clsx(selectClass, 'lg:w-40')}>
          <option value="all">All seasons</option>
          {seasons.map((s) => <option key={s.id} value={s.id}>{s.id}</option>)}
        </select>
        <Button onClick={() => setEditing('new')} className="col-span-2 h-11"><Plus size={16} className="mr-1.5" /> Add people</Button>
      </div>

      {message && (message.ok ? <p role="status" className="p-3 bg-emerald-50 text-emerald-800 text-sm rounded-xl">{message.text}</p> : <ErrorNote>{message.text}</ErrorNote>)}

      <div className="flex flex-wrap items-center gap-x-4 gap-y-2 text-sm">
        <label className="flex items-center gap-2 min-h-11 font-medium">
          <input type="checkbox" className="w-5 h-5 accent-primary" checked={allSelected} onChange={() => setSelected(allSelected ? [] : shown.map((m) => m.id))} />
          Select all {shown.length}
        </label>
        {selectedShown.length > 0 && (
          <div className="flex items-center gap-2">
            <select aria-label="Season to give" value={grantSeason} onChange={(e) => setGrantSeason(e.target.value)} className={clsx(selectClass, 'w-32')}>
              <option value="">Season...</option>
              {seasons.map((s) => <option key={s.id} value={s.id}>{s.id}</option>)}
            </select>
            <Button size="sm" className="h-11" disabled={!grantSeason || busy === 'grant'} onClick={grant}>Give to {selectedShown.length}</Button>
          </div>
        )}
      </div>

      <ul className="divide-y divide-gray-100">
        {shown.map((m) => (
          <li key={m.id} className={clsx('py-3 flex flex-wrap md:flex-nowrap items-center gap-x-3 gap-y-2', m.disabled && 'bg-gray-50')}>
            <label className="w-8 h-11 flex items-center justify-center shrink-0">
              <input
                type="checkbox"
                aria-label={`Select ${m.email}`}
                className="w-5 h-5 accent-primary"
                checked={selected.includes(m.id)}
                onChange={() => setSelected((old) => (old.includes(m.id) ? old.filter((x) => x !== m.id) : [...old, m.id]))}
              />
            </label>
            <div className="flex-1 min-w-0 basis-[70%] md:basis-0">
              <p className="font-bold text-text truncate">{m.name || m.email}</p>
              <p className="text-xs text-gray-500 truncate">{m.name ? m.email : 'Has not signed in yet'}</p>
            </div>
            <div className="flex flex-wrap gap-1.5 pl-11 md:pl-0 md:justify-end">
              {m.disabled && <Badge variant="error">Disabled</Badge>}
              {m.role !== 'member' && <Badge>{m.role}</Badge>}
              {m.seasons.length ? m.seasons.map((s) => (
                <Badge key={s.id} variant="success">{s.id}</Badge>
              )) : <Badge variant="warning">No season</Badge>}
            </div>
            <div className="flex gap-2 pl-11 md:pl-0 shrink-0">
              <Button size="sm" variant="outline" className="min-h-11 md:min-h-9" aria-label={`Edit ${m.email}`} onClick={() => setEditing(m)}><Edit2 size={14} className="mr-1.5" /> Edit</Button>
              <Button size="sm" variant={m.disabled ? 'outline' : 'danger'} className="min-h-11 md:min-h-9 w-24" disabled={busy === m.id} aria-label={`${m.disabled ? 'Enable' : 'Disable'} ${m.email}`} onClick={() => toggleAccess(m)}>
                {busy === m.id ? <Loader2 size={14} className="animate-spin" /> : m.disabled ? 'Enable' : 'Disable'}
              </Button>
            </div>
          </li>
        ))}
        {shown.length === 0 && <li className="py-10 text-center text-gray-500">Nobody matches.</li>}
      </ul>

      {editing && (
        <MemberModal
          member={editing === 'new' ? undefined : editing}
          seasons={seasons}
          onClose={() => setEditing(null)}
          onSaved={(text) => {
            setMessage({ ok: true, text });
            onChanged();
          }}
        />
      )}
    </Card>
  );
};

const MemberModal = ({ member, seasons, onClose, onSaved }: { member?: Member; seasons: SeasonRow[]; onClose: () => void; onSaved: (text: string) => void }) => {
  const [emails, setEmails] = useState(member?.email ?? '');
  const [role, setRole] = useState<Role>(member?.role ?? 'member');
  const [disabled, setDisabled] = useState(member?.disabled ?? false);
  const [grants, setGrants] = useState<Member['seasons']>(
    member?.seasons ?? seasons.filter((s) => s.is_default).map((s) => ({ id: s.id, team: null }))
  );
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string>();

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    const list = [...new Set(emails.toLowerCase().split(/[\s,;]+/).filter(Boolean))];
    const wrong = list.filter((x) => !EMAIL.test(x));
    if (!list.length) return setError('Enter an email address.');
    if (wrong.length) return setError(`Not a valid email: ${wrong.join(', ')}`);
    if (member && list.length > 1) return setError('Enter one email address.');
    setSaving(true);
    setError(undefined);
    const failed: string[] = [];
    for (const email of list) {
      const { error } = await saveMember({ id: member?.id, email, role, disabled, seasons: grants });
      if (error) failed.push(`${email}: ${error.code === '23505' ? 'already on the list' : errorMessage(error)}`);
    }
    setSaving(false);
    const done = list.length - failed.length;
    if (done) onSaved(member ? `${list[0]} was updated.` : `${done} added. They can now sign in with Google.`);
    if (!failed.length) return onClose();
    setError(failed.join(' — '));
    if (!member) setEmails(failed.map((f) => f.split(':')[0]).join('\n'));
  };

  return (
    <Modal isOpen onClose={onClose} title={member ? 'Edit access' : 'Add people'} size="lg">
      <form onSubmit={submit} className="space-y-5">
        <ErrorNote>{error}</ErrorNote>
        {member ? (
          <Input label="Email" type="email" required value={emails} onChange={(e) => setEmails(e.target.value)} />
        ) : (
          <div className="space-y-1.5">
            <label htmlFor="new-emails" className="text-sm font-semibold text-gray-700">Emails (one or several)</label>
            <textarea id="new-emails" required rows={3} value={emails} onChange={(e) => setEmails(e.target.value)} placeholder={'name@example.com'} className="w-full px-4 py-3 rounded-xl border border-gray-200 focus:border-primary outline-none" />
            <p className="text-xs text-gray-500">No email is sent. Tell them to sign in with Google using this address.</p>
          </div>
        )}
        <div className="space-y-1.5">
          <label htmlFor="member-role" className="text-sm font-semibold text-gray-700">Role</label>
          <select id="member-role" value={role} onChange={(e) => setRole(e.target.value as Role)} className={selectClass}>
            <option value="member">Member: edits their own contacts</option>
            <option value="secretary">Secretary: also sees the Secretary page</option>
            <option value="admin">Admin: manages everything</option>
          </select>
        </div>
        <fieldset className="space-y-2">
          <legend className="text-sm font-semibold text-gray-700 mb-1.5">Seasons this person can see</legend>
          {seasons.map((s) => {
            const grant = grants.find((g) => g.id === s.id);
            return (
              <div key={s.id} className="flex flex-wrap items-center gap-2 p-2 rounded-xl border border-gray-100">
                <label className="flex items-center gap-2.5 min-h-11 flex-1 font-medium">
                  <input
                    type="checkbox"
                    className="w-5 h-5 accent-primary"
                    checked={!!grant}
                    onChange={() => setGrants((old) => (grant ? old.filter((g) => g.id !== s.id) : [...old, { id: s.id, team: null }]))}
                  />
                  {s.name}
                </label>
                {grant && (
                  <select
                    aria-label={`Team in ${s.name}`}
                    value={grant.team ?? ''}
                    onChange={(e) => setGrants((old) => old.map((g) => (g.id === s.id ? { ...g, team: (e.target.value || null) as Team | null } : g)))}
                    className={clsx(selectClass, 'w-40')}
                  >
                    <option value="">No team</option>
                    <option value="sponsoring">Sponsoring</option>
                    <option value="logistics">Logistics</option>
                    <option value="both">Both teams</option>
                  </select>
                )}
              </div>
            );
          })}
        </fieldset>
        {member && (
          <label className="flex items-center gap-2.5 min-h-11 font-medium">
            <input type="checkbox" className="w-5 h-5 accent-primary" checked={!disabled} onChange={() => setDisabled(!disabled)} />
            Can sign in
          </label>
        )}
        <Button type="submit" fullWidth disabled={saving}>{saving ? 'Saving...' : 'Save'}</Button>
      </form>
    </Modal>
  );
};

/* ── Seasons ── */

const Seasons = ({ seasons, members, onChanged }: { seasons: SeasonRow[]; members: Member[]; onChanged: () => void }) => {
  const [year, setYear] = useState(String((seasons[0]?.id ?? 2026) + 1));
  const [error, setError] = useState<string>();
  const [busy, setBusy] = useState(false);

  const save = async (s: SeasonRow) => {
    setBusy(true);
    setError(undefined);
    const { error } = await supabase.rpc('save_season', { p_id: s.id, p_name: s.name, p_status: s.status, p_default: s.is_default });
    setBusy(false);
    if (error) return setError(errorMessage(error));
    onChanged();
  };

  const create = (e: React.FormEvent) => {
    e.preventDefault();
    const id = Number(year);
    if (seasons.some((s) => s.id === id)) return setError(`${id} already exists.`);
    void save({ id, name: `Season ${id}`, status: 'active', is_default: false });
  };

  return (
    <div className="space-y-4">
      <ErrorNote>{error}</ErrorNote>
      <div className="grid md:grid-cols-2 gap-4">
        {seasons.map((s) => (
          <Card key={s.id} className="p-5 space-y-4 border-0 shadow-lg">
            <div className="flex items-start justify-between gap-3">
              <div>
                <h2 className="text-lg font-bold">{s.name}</h2>
                <p className="text-sm text-gray-500">{members.filter((m) => !m.disabled && m.seasons.some((g) => g.id === s.id)).length} people have access</p>
              </div>
              <div className="flex gap-1.5">
                {s.is_default && <Badge>Default</Badge>}
                <Badge variant={s.status === 'active' ? 'success' : 'warning'}>{s.status === 'active' ? 'Active' : 'Read-only'}</Badge>
              </div>
            </div>
            <div className="flex flex-wrap gap-2">
              <Button size="sm" variant="outline" className="min-h-11" disabled={busy} onClick={() => save({ ...s, status: s.status === 'active' ? 'read_only' : 'active' })}>
                {s.status === 'active' ? <><Lock size={14} className="mr-1.5" /> Make read-only</> : 'Make active'}
              </Button>
              {!s.is_default && (
                <Button size="sm" variant="outline" className="min-h-11" disabled={busy} onClick={() => save({ ...s, is_default: true })}>Open by default</Button>
              )}
            </div>
          </Card>
        ))}
      </div>
      <Card className="p-5 border-0 shadow-lg">
        <form onSubmit={create} className="flex flex-wrap items-end gap-3">
          <Input label="New season (year)" type="number" min={2000} max={2100} required value={year} onChange={(e) => setYear(e.target.value)} className="w-40" />
          <Button type="submit" className="h-[50px]" disabled={busy}><Plus size={16} className="mr-1.5" /> Create</Button>
          <p className="text-sm text-gray-500 basis-full">It starts empty and only you can see it. Then give it to people in the People tab.</p>
        </form>
      </Card>
    </div>
  );
};

/* ── Copy contacts ── */

const CopyContacts = () => {
  const { seasons } = useAccess();
  const targets = seasons.filter((s) => s.status === 'active');
  const [to, setTo] = useState(targets[0]?.id ?? 0);
  const [from, setFrom] = useState(seasons.find((s) => s.id !== targets[0]?.id)?.id ?? 0);

  if (seasons.length < 2 || !targets.length)
    return (
      <Card className="p-6 border-0 shadow-lg text-gray-600">
        To copy contacts, you need access to two seasons, and the one you copy to must be active.
      </Card>
    );

  const sources = seasons.filter((s) => s.id !== to);
  const source = sources.some((s) => s.id === from) ? from : sources[0].id;

  return (
    <Card className="p-4 md:p-6 space-y-5 border-0 shadow-lg">
      <p className="text-sm text-gray-600">Copies are new records. Changing or deleting a copy never changes the original, and copying gives no points.</p>
      <div className="grid grid-cols-2 gap-3 max-w-lg">
        <div>
          <label htmlFor="copy-from" className="block text-sm font-semibold text-gray-700 mb-1">From</label>
          <select id="copy-from" className={selectClass} value={source} onChange={(e) => setFrom(Number(e.target.value))}>
            {sources.map((s) => <option key={s.id} value={s.id}>{s.name}</option>)}
          </select>
        </div>
        <div>
          <label htmlFor="copy-to" className="block text-sm font-semibold text-gray-700 mb-1">To</label>
          <select id="copy-to" className={selectClass} value={to} onChange={(e) => setTo(Number(e.target.value))}>
            {targets.map((s) => <option key={s.id} value={s.id}>{s.name}</option>)}
          </select>
        </div>
      </div>
      <CopyList key={`${source}-${to}`} from={source} to={to} />
    </Card>
  );
};

const CopyList = ({ from, to }: { from: number; to: number }) => {
  const [kind, setKind] = useState<Kind>('companies');
  const [search, setSearch] = useState('');
  const [status, setStatus] = useState('all');
  const [selected, setSelected] = useState<Set<number>>(new Set());
  const [assign, setAssign] = useState('');
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState<{ ok: boolean; text: string }>();
  const load = useCallback(async () => {
    const [contacts, target, people] = await Promise.all([loadContacts(kind, from), loadContacts(kind, to), loadPeople(to)]);
    const copied = new Set((target as { copied_from_id?: number | null }[]).map((c) => c.copied_from_id));
    return { contacts: contacts.filter((c) => !copied.has(c.id)), copied: contacts.filter((c) => copied.has(c.id)).length, people };
  }, [kind, from, to]);
  const { data, error, reload } = useLoad(load);

  if (!data) return <PageState error={error} reload={reload} />;
  const shown = data.contacts.filter((c) => (status === 'all' || c.status === status) && advancedMatch(c, search));
  const chosen = shown.filter((c) => selected.has(c.id)).map((c) => c.id);
  const all = shown.length > 0 && chosen.length === shown.length;
  const statuses = [...new Set(data.contacts.map((c) => c.status).filter((s): s is string => !!s))];

  const copy = async () => {
    setBusy(true);
    setMessage(undefined);
    const { data: count, error } = await supabase.rpc('copy_contacts', { p_kind: kind, p_ids: chosen, p_to: to, p_assign: assign || null });
    setBusy(false);
    if (error) return setMessage({ ok: false, text: errorMessage(error) });
    setMessage({ ok: true, text: `${count} contacts copied to ${to}.` });
    setSelected(new Set());
    reload();
  };

  return (
    <div className="space-y-4">
      <div className="grid grid-cols-2 md:flex gap-2 md:gap-3">
        <select aria-label="What to copy" value={kind} onChange={(e) => { setKind(e.target.value as Kind); setStatus('all'); setSelected(new Set()); }} className={clsx(selectClass, 'md:w-40')}>
          <option value="companies">Companies</option>
          <option value="logistics">Logistics</option>
        </select>
        <select aria-label="Filter by status" value={status} onChange={(e) => setStatus(e.target.value)} className={clsx(selectClass, 'md:w-40 capitalize')}>
          <option value="all">All statuses</option>
          {statuses.map((s) => <option key={s} value={s}>{s}</option>)}
        </select>
        <input aria-label="Search contacts" placeholder="Search name, event, notes..." value={search} onChange={(e) => setSearch(e.target.value)} className={clsx(selectClass, 'col-span-2 flex-1')} />
      </div>

      {message && (message.ok ? <p role="status" className="p-3 bg-emerald-50 text-emerald-800 text-sm rounded-xl">{message.text}</p> : <ErrorNote>{message.text}</ErrorNote>)}

      <div className="flex flex-wrap items-center justify-between gap-2 text-sm">
        <label className="flex items-center gap-2 min-h-11 font-medium">
          <input type="checkbox" className="w-5 h-5 accent-primary" checked={all} onChange={() => setSelected(all ? new Set() : new Set(shown.map((c) => c.id)))} />
          Select all {shown.length}
        </label>
        {data.copied > 0 && <span className="text-gray-500">{data.copied} already copied</span>}
      </div>

      <ul className="max-h-[45vh] overflow-y-auto divide-y divide-gray-100 border border-gray-100 rounded-xl">
        {shown.map((c) => (
          <li key={c.id}>
            <label className="flex items-center gap-3 px-3 py-2 min-h-11 hover:bg-gray-50 cursor-pointer">
              <input
                type="checkbox"
                className="w-5 h-5 shrink-0 accent-primary"
                checked={selected.has(c.id)}
                onChange={() => setSelected((old) => {
                  const next = new Set(old);
                  if (!next.delete(c.id)) next.add(c.id);
                  return next;
                })}
              />
              <span className="flex-1 min-w-0">
                <span className="block font-semibold text-sm truncate">{c.name}</span>
                <span className="block text-xs text-gray-500 truncate">{[c.type, c.events?.name, c.status, ownerName(c)].filter(Boolean).join(' • ')}</span>
              </span>
            </label>
          </li>
        ))}
        {shown.length === 0 && <li className="py-10 text-center text-gray-500 text-sm">Nothing left to copy here.</li>}
      </ul>

      <div className="flex flex-col sm:flex-row gap-3 sm:items-end">
        <div className="flex-1">
          <label htmlFor="copy-assign" className="block text-sm font-semibold text-gray-700 mb-1">Assign the copies to</label>
          <select id="copy-assign" className={selectClass} value={assign} onChange={(e) => setAssign(e.target.value)}>
            <option value="">Nobody yet (only admins can edit them)</option>
            {data.people.filter((p) => !p.disabled).map((p) => <option key={p.user_id} value={p.user_id}>{p.full_name || p.email}</option>)}
          </select>
        </div>
        <Button className="h-11" disabled={!chosen.length || busy} onClick={copy}>
          {busy ? <Loader2 size={16} className="animate-spin" /> : `Copy ${chosen.length} to ${to}`}
        </Button>
      </div>
    </div>
  );
};

/* ── History ── */

const describe = ({ action, details }: LogRow) => {
  const d = details as { role?: string; disabled?: boolean; seasons?: { id: number }[]; people?: number; count?: number; kind?: string; status?: string };
  return [
    action === 'season created' || action === 'season changed' ? d.status?.replace('_', '-') : undefined,
    d.role && `role ${d.role}`,
    d.disabled !== undefined && (d.disabled ? 'disabled' : 'can sign in'),
    d.seasons && `seasons ${d.seasons.map((s) => s.id).join(', ') || 'none'}`,
    d.people !== undefined && `${d.people} people`,
    d.count !== undefined && `${d.count} ${d.kind}`,
  ].filter(Boolean).join(' • ');
};

const AccessHistory = ({ log }: { log: LogRow[] }) => (
  <Card className="p-4 md:p-6 border-0 shadow-lg">
    <ul className="divide-y divide-gray-100">
      {log.map((row) => (
        <li key={row.id} className="py-3 text-sm">
          <p className="font-semibold break-words"><span className="capitalize">{row.action}</span>: {row.target}</p>
          <p className="text-gray-600 break-words">{describe(row)}</p>
          <p className="text-xs text-gray-500 break-words">{new Date(row.at).toLocaleString('en-GB')} by {row.actor ?? 'system'}</p>
        </li>
      ))}
      {log.length === 0 && <li className="py-8 text-center text-gray-500">No changes yet.</li>}
    </ul>
  </Card>
);
