import { useCallback, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import {
  ArrowLeft, Copy, Download, Check, Calendar, Target, Edit2,
  Plus, ClipboardCheck, AlertCircle, Filter,
  Search, X, Phone, Mail, Globe, Users, Building2
} from 'lucide-react';
import { clsx } from 'clsx';
import { Button } from '../components/ui/Button';
import { Badge } from '../components/ui/Badge';
import { Card } from '../components/ui/Card';
import { PageState } from '../components/ui/States';
import { ResourceIcon } from '../components/ResourceIcon';
import { EventFormModal } from '../components/EventFormModal';
import { useAccess } from '../lib/access';
import { useLoad } from '../hooks/useLoad';
import { COMPANY_STATUSES, LOGISTICS_TYPES, METHODS, formatDate, loadContacts, loadEvents, loadPeople, methodLabel, ownerName, statusVariant } from '../lib/data';
import { advancedMatch } from '../utils/search';
import { eventLook } from '../lib/events';
import { TEMPLATE_SEASON, outreachEmail, sponsorshipLetter } from '../lib/eventTemplates';

const SPONSOR_ITEMS_PER_PAGE = 20;

const METHOD_STYLES: Record<string, { icon: React.ElementType; className: string }> = {
  call: { icon: Phone, className: 'text-emerald-700 bg-emerald-50' },
  email: { icon: Mail, className: 'text-blue-700 bg-blue-50' },
  linkedin: { icon: Globe, className: 'text-sky-700 bg-sky-50' },
  social_media: { icon: Globe, className: 'text-purple-700 bg-purple-50' },
  outing: { icon: Users, className: 'text-amber-700 bg-amber-50' },
};

const MethodBadge = ({ method }: { method: string | null }) => {
  const style = METHOD_STYLES[method ?? ''];
  if (!style) return <span className="text-xs text-gray-500">-</span>;
  return (
    <span className={clsx('inline-flex items-center gap-1 text-[11px] font-semibold px-2 py-0.5 rounded-md whitespace-nowrap', style.className)}>
      <style.icon size={11} /> {methodLabel(method)}
    </span>
  );
};

export const EventDossier = () => {
  const eventId = Number(useParams().id);
  const navigate = useNavigate();
  const { season, isAdmin, canWrite } = useAccess();
  const [activeTab, setActiveTab] = useState<'overview' | 'sponsoring' | 'logistics' | 'documents' | 'stats'>('overview');
  const [isEditing, setIsEditing] = useState(false);
  const [copied, setCopied] = useState<'letter' | 'email' | 'failed' | null>(null);
  const [logisticsTypeFilter, setLogisticsTypeFilter] = useState<string>('all');

  // Sponsorship table filters & pagination
  const [sponsorSearch, setSponsorSearch] = useState('');
  const [sponsorStatusFilter, setSponsorStatusFilter] = useState<string>('all');
  const [sponsorMethodFilter, setSponsorMethodFilter] = useState<string>('all');
  const [sponsorManagerFilter, setSponsorManagerFilter] = useState<string>('all');
  const [sponsorPage, setSponsorPage] = useState(1);

  const load = useCallback(async () => {
    const event = (await loadEvents(season.id)).find((e) => e.id === eventId);
    if (!event) throw new Error(`This event is not in ${season.name}.`);
    const [companies, allLogistics, people] = await Promise.all([
      loadContacts('companies', season.id, eventId),
      loadContacts('logistics', season.id),
      loadPeople(season.id),
    ]);
    return {
      event,
      companies,
      resources: allLogistics.filter((l) => l.event_id === eventId),
      unlinkedResources: allLogistics.filter((l) => !l.event_id).length,
      teamSize: people.filter((p) => !p.disabled).length,
    };
  }, [season.id, season.name, eventId]);
  const { data, error, reload } = useLoad(load);

  const filterSponsors = (set: (value: string) => void) => (value: string) => {
    set(value);
    setSponsorPage(1);
  };

  if (!data)
    return (
      <div>
        <Link to="/events" className="inline-flex items-center gap-2 min-h-11 text-gray-500 hover:text-text font-medium text-sm">
          <ArrowLeft size={16} /> Back to Event Workspaces
        </Link>
        <PageState error={error} reload={reload} />
      </div>
    );

  const { event, companies, resources, unlinkedResources, teamSize } = data;
  const { logo, gradient, light } = eventLook(event.name);
  const eventDate = event.event_date ? formatDate(event.event_date) : 'Not set';
  const letter = sponsorshipLetter(event.name);
  const email = outreachEmail(event.name);

  const copy = async (what: 'letter' | 'email', text: string) => {
    try {
      await navigator.clipboard.writeText(text);
      setCopied(what);
    } catch {
      setCopied('failed');
    }
    setTimeout(() => setCopied(null), 2500);
  };

  // Stats calculation
  const totalSponsors = companies.length;
  const signedSponsors = companies.filter(c => c.status === 'signed').length;
  const logisticsBooked = resources.filter(r => r.status === 'booked').length;
  const logisticsPercent = resources.length ? Math.round((logisticsBooked / resources.length) * 100) : 0;

  return (
    <div className="space-y-6 max-w-6xl mx-auto pb-16 px-1 md:px-0">
      {/* Back navigation */}
      <button
        onClick={() => navigate('/events')}
        className="flex items-center gap-2 min-h-11 text-gray-500 hover:text-text transition-colors font-medium text-sm"
      >
        <ArrowLeft size={16} /> Back to Event Workspaces
      </button>

      {/* Cover Header */}
      <div className={clsx('relative overflow-hidden rounded-3xl bg-gradient-to-r shadow-xl p-5 md:p-8 flex flex-col md:flex-row justify-between items-start md:items-end gap-5', gradient, light ? 'text-text' : 'text-white')}>
        <div className="flex gap-4 items-center min-w-0">
          <div className="h-16 w-16 shrink-0 bg-white rounded-2xl p-2 flex items-center justify-center shadow-lg">
            {logo ? (
              <img src={logo} alt="" className="w-full h-full object-contain" />
            ) : (
              <Calendar size={28} className="text-gray-500" />
            )}
          </div>
          <div className="space-y-1 min-w-0">
            <div className="flex flex-wrap items-center gap-2">
              <h1 className="text-2xl md:text-3xl font-black tracking-tight break-words min-w-0">{event.name}</h1>
              <Badge className="bg-white/90 text-text">{event.status ?? 'planned'}</Badge>
            </div>
            <p className="text-sm flex items-center gap-1.5">
              <Calendar size={14} /> Date: {eventDate}
            </p>
          </div>
        </div>

        <div className={clsx('rounded-2xl px-4 py-3 text-sm font-semibold flex items-center gap-4', light ? 'bg-white/70' : 'bg-white/10')}>
          <div>
            <span className="block text-[11px] uppercase font-bold">Signed sponsors</span>
            <span className="font-extrabold text-base">{signedSponsors} / {totalSponsors}</span>
          </div>
          <div className={clsx('w-px h-8', light ? 'bg-black/20' : 'bg-white/30')}></div>
          <div>
            <span className="block text-[11px] uppercase font-bold">Logistics booked</span>
            <span className="font-extrabold text-base">{logisticsBooked} / {resources.length}</span>
          </div>
        </div>
      </div>

      {/* Tabs navigation */}
      <div className="border-b border-gray-200 flex gap-2 md:gap-4 overflow-x-auto pb-px hide-scrollbar">
        {(['overview', 'sponsoring', 'logistics', 'documents', 'stats'] as const).map((tab) => (
          <button
            key={tab}
            aria-pressed={activeTab === tab}
            onClick={() => setActiveTab(tab)}
            className={`py-3.5 px-2 md:px-4 text-[13px] md:text-sm font-bold border-b-2 transition-all capitalize whitespace-nowrap ${
              activeTab === tab
                ? 'border-primary text-primary font-bold'
                : 'border-transparent text-gray-500 hover:text-text'
            }`}
          >
            {tab}
          </button>
        ))}
      </div>

      {/* Tab Panels */}
      <div className="mt-6">
        
        {/* TAB 1: OVERVIEW */}
        {activeTab === 'overview' && (
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
            <div className="lg:col-span-2 space-y-6">
              <Card className="p-6 border-0 shadow-lg rounded-2xl bg-white space-y-4">
                <div className="flex items-center justify-between gap-3">
                  <h2 className="font-bold text-lg text-text">Description</h2>
                  {isAdmin && canWrite && (
                    <Button size="sm" variant="outline" onClick={() => setIsEditing(true)}><Edit2 size={14} className="mr-1.5" /> Edit</Button>
                  )}
                </div>
                <p className="text-gray-600 leading-relaxed text-sm md:text-base whitespace-pre-wrap break-words">
                  {event.description || 'No description yet.'}
                </p>
              </Card>

              {/* Quick Tasks status */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <Card className="p-5 border-0 shadow-lg rounded-2xl bg-white flex items-center gap-4">
                  <div className="p-3 bg-primary/10 text-primary rounded-xl shrink-0">
                    <Target size={20} />
                  </div>
                  <div>
                    <span className="block text-xs text-gray-500 font-semibold uppercase">Sponsorship pipeline</span>
                    <span className="font-extrabold text-text text-base">{signedSponsors} Signed Contracts</span>
                  </div>
                </Card>
                <Card className="p-5 border-0 shadow-lg rounded-2xl bg-white flex items-center gap-4">
                  <div className="p-3 bg-secondary/10 text-secondary rounded-xl shrink-0">
                    <ClipboardCheck size={20} />
                  </div>
                  <div>
                    <span className="block text-xs text-gray-500 font-semibold uppercase">Logistics status</span>
                    <span className="font-extrabold text-text text-base">{logisticsPercent}% items booked</span>
                  </div>
                </Card>
              </div>
            </div>

            {/* Right details sidebar */}
            <div className="space-y-6">
              <Card className="p-5 border-0 shadow-lg rounded-2xl bg-white space-y-4">
                <h2 className="font-bold text-base text-text">Event Details</h2>
                <div className="space-y-3 text-xs md:text-sm">
                  <div className="flex justify-between py-1 border-b border-gray-50">
                    <span className="text-gray-500 font-semibold">Event Name</span>
                    <span className="font-bold text-text">{event.name}</span>
                  </div>
                  <div className="flex justify-between py-1 border-b border-gray-50">
                    <span className="text-gray-500 font-semibold">Date</span>
                    <span className="font-bold text-text">{eventDate}</span>
                  </div>
                  <div className="flex justify-between py-1 border-b border-gray-50">
                    <span className="text-gray-500 font-semibold">Event Status</span>
                    <Badge variant={event.status === 'ongoing' ? 'default' : 'success'}>{event.status ?? 'planned'}</Badge>
                  </div>
                  <div className="flex justify-between py-1">
                    <span className="text-gray-500 font-semibold">People in this season</span>
                    <span className="font-bold text-primary">{teamSize}</span>
                  </div>
                </div>
              </Card>
            </div>
          </div>
        )}

        {/* TAB 2: SPONSORSHIP */}
        {activeTab === 'sponsoring' && (() => {
          const uniqueManagers = Array.from(new Set(companies.map(ownerName)));

          const filteredCompanies = companies.filter(company => {
            const matchesSearch = advancedMatch(company, sponsorSearch);

            const matchesStatus = sponsorStatusFilter === 'all' || company.status === sponsorStatusFilter;
            const matchesMethod = sponsorMethodFilter === 'all' || company.contact_method === sponsorMethodFilter;
            const matchesManager = sponsorManagerFilter === 'all' || ownerName(company) === sponsorManagerFilter;

            return matchesSearch && matchesStatus && matchesMethod && matchesManager;
          });

          const sponsorTotalPages = Math.ceil(filteredCompanies.length / SPONSOR_ITEMS_PER_PAGE) || 1;
          const safeSponsorPage = Math.min(Math.max(sponsorPage, 1), sponsorTotalPages);
          const sponsorStartIndex = (safeSponsorPage - 1) * SPONSOR_ITEMS_PER_PAGE;
          const sponsorEndIndex = Math.min(sponsorStartIndex + SPONSOR_ITEMS_PER_PAGE, filteredCompanies.length);
          const paginatedCompanies = filteredCompanies.slice(sponsorStartIndex, sponsorEndIndex);

          const hasActiveFilters = Boolean(
            sponsorSearch || sponsorStatusFilter !== 'all' || sponsorMethodFilter !== 'all' || sponsorManagerFilter !== 'all'
          );

          return (
            <div className="space-y-6">
              <div className="flex justify-between items-center flex-wrap gap-4">
                <div>
                  <h2 className="font-bold text-lg text-text">Sponsorship Pipeline</h2>
                  <p className="text-xs text-gray-500">List of partners and companies targeted for this event.</p>
                </div>
                {canWrite && (
                  <Button size="sm" className="min-h-11" onClick={() => navigate(`/teams/sponsoring/${event.id}/add`)}>
                    <Plus size={14} className="mr-1" /> Add Partner Contract
                  </Button>
                )}
              </div>

              {/* Visual Funnel Cards (Clickable Filter) */}
              <div className="grid grid-cols-2 md:grid-cols-4 gap-3 md:gap-4">
                {(['contacted', 'pending', 'signed', 'rejected'] as const).map(stage => {
                  const count = companies.filter(c => c.status === stage).length;
                  const isSelected = sponsorStatusFilter === stage;
                  return (
                    <button
                      key={stage}
                      type="button"
                      aria-pressed={isSelected}
                      onClick={() => filterSponsors(setSponsorStatusFilter)(isSelected ? 'all' : stage)}
                      className={clsx(
                        "p-4 border text-left rounded-2xl transition-all cursor-pointer select-none relative overflow-hidden group",
                        isSelected
                          ? "bg-primary/[0.04] border-primary shadow-sm ring-2 ring-primary/20 scale-[1.01]"
                          : "bg-white border-gray-100 hover:border-gray-200 hover:shadow-sm"
                      )}
                    >
                      <div className="flex items-center justify-between">
                        <span className={clsx(
                          "text-[11px] font-bold uppercase tracking-wider",
                          isSelected ? "text-primary" : "text-gray-500"
                        )}>
                          {stage}
                        </span>
                        {isSelected && (
                          <span className="w-2 h-2 rounded-full bg-primary" />
                        )}
                      </div>
                      <h3 className={clsx(
                        "text-2xl font-black mt-1",
                        stage === 'signed' ? "text-emerald-600" :
                        stage === 'rejected' ? "text-rose-500" :
                        stage === 'pending' ? "text-amber-500" : "text-blue-500"
                      )}>
                        {count}
                      </h3>
                      <span className="text-[11px] text-gray-500 font-medium block mt-0.5">
                        {isSelected ? 'Click to show all' : 'Click to filter'}
                      </span>
                    </button>
                  );
                })}
              </div>

              {/* Filter & Search Toolbar */}
              <div className="bg-white p-3 md:p-4 rounded-2xl border border-gray-100 shadow-sm flex flex-col lg:flex-row gap-3 items-stretch lg:items-center justify-between">
                {/* Search Bar */}
                <div className="relative lg:flex-1 lg:max-w-md">
                  <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-500 w-4 h-4" />
                  <input
                    type="text"
                    aria-label="Search contacts"
                    placeholder="Search contacts by company, manager, notes..."
                    value={sponsorSearch}
                    onChange={(e) => filterSponsors(setSponsorSearch)(e.target.value)}
                    className="w-full pl-9 pr-9 h-11 text-xs md:text-sm rounded-xl border border-gray-200 focus:border-primary outline-none transition-all bg-gray-50/50 focus:bg-white"
                  />
                  {sponsorSearch && (
                    <button
                      type="button"
                      aria-label="Clear search"
                      onClick={() => setSponsorSearch('')}
                      className="absolute right-0 top-1/2 -translate-y-1/2 p-3.5 text-gray-500 hover:text-gray-600"
                    >
                      <X size={14} />
                    </button>
                  )}
                </div>

                {/* Select Dropdowns */}
                <div className="grid grid-cols-2 sm:flex items-center gap-2">
                  <select
                    aria-label="Filter by status"
                    value={sponsorStatusFilter}
                    onChange={(e) => filterSponsors(setSponsorStatusFilter)(e.target.value)}
                    className="px-3 h-11 md:h-9 min-w-0 text-xs font-semibold rounded-xl border border-gray-200 bg-white text-gray-700 outline-none focus:border-primary cursor-pointer flex-1 sm:flex-none"
                  >
                    <option value="all">All Statuses</option>
                    {COMPANY_STATUSES.map((o) => <option key={o.value} value={o.value}>{o.label}</option>)}
                  </select>

                  <select
                    aria-label="Filter by method"
                    value={sponsorMethodFilter}
                    onChange={(e) => filterSponsors(setSponsorMethodFilter)(e.target.value)}
                    className="px-3 h-11 md:h-9 min-w-0 text-xs font-semibold rounded-xl border border-gray-200 bg-white text-gray-700 outline-none focus:border-primary cursor-pointer capitalize flex-1 sm:flex-none"
                  >
                    <option value="all">All Methods</option>
                    {METHODS.map((o) => <option key={o.value} value={o.value}>{o.label}</option>)}
                  </select>

                  {uniqueManagers.length > 1 && (
                    <select
                      aria-label="Filter by manager"
                      value={sponsorManagerFilter}
                      onChange={(e) => filterSponsors(setSponsorManagerFilter)(e.target.value)}
                      className="px-3 h-11 md:h-9 min-w-0 text-xs font-semibold rounded-xl border border-gray-200 bg-white text-gray-700 outline-none focus:border-primary cursor-pointer flex-1 sm:flex-none"
                    >
                      <option value="all">All Managers</option>
                      {uniqueManagers.map(m => (
                        <option key={m} value={m}>{m}</option>
                      ))}
                    </select>
                  )}

                  {hasActiveFilters && (
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() => {
                        setSponsorSearch('');
                        setSponsorStatusFilter('all');
                        setSponsorMethodFilter('all');
                        setSponsorManagerFilter('all');
                      }}
                      className="h-9 px-3 text-xs text-rose-500 border-rose-200 hover:bg-rose-50 rounded-xl whitespace-nowrap"
                    >
                      Reset
                    </Button>
                  )}
                </div>
              </div>

              {/* Table Card */}
              <Card className="border-0 shadow-lg rounded-2xl md:rounded-3xl overflow-hidden bg-white">
                <div className="overflow-x-auto">
                  <table className="w-full text-left border-collapse text-xs md:text-sm">
                    <thead>
                      <tr className="bg-gray-50/80 text-gray-500 font-bold border-b border-gray-100 uppercase tracking-wider text-[11px]">
                        <th className="p-4 pl-6">Company</th>
                        <th className="p-4">Status</th>
                        <th className="p-4">Contact Method</th>
                        <th className="p-4">Assigned Manager</th>
                        <th className="p-4 pr-6">Notes</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-gray-100 font-medium">
                      {paginatedCompanies.length > 0 ? (
                        paginatedCompanies.map((company) => (
                          <tr key={company.id} className="hover:bg-primary/[0.02] transition-colors group">
                            <td className="p-4 pl-6 font-bold text-text">
                              <div className="flex items-center gap-2.5">
                                <div className="w-7 h-7 rounded-lg bg-primary/10 text-primary flex items-center justify-center font-bold text-xs shrink-0">
                                  {company.name.charAt(0).toUpperCase()}
                                </div>
                                <span className="truncate max-w-[180px] md:max-w-xs">{company.name}</span>
                              </div>
                            </td>
                            <td className="p-4">
                              <Badge variant={statusVariant(company.status)} className="text-[11px] px-2 py-0.5">
                                {company.status ?? 'pending'}
                              </Badge>
                            </td>
                            <td className="p-4">
                              <MethodBadge method={company.contact_method} />
                            </td>
                            <td className="p-4">
                              <div className="flex items-center gap-2">
                                <div className="w-5 h-5 rounded-full bg-gray-100 flex items-center justify-center text-[11px] font-bold text-gray-600 shrink-0">
                                  {ownerName(company).charAt(0).toUpperCase()}
                                </div>
                                <span className="text-gray-600 text-xs truncate max-w-[130px]">{ownerName(company)}</span>
                              </div>
                            </td>
                            <td className="p-4 pr-6 text-gray-500 text-xs italic">
                              <span className="line-clamp-1 max-w-[200px]" title={company.notes || ''}>
                                {company.notes || '-'}
                              </span>
                            </td>
                          </tr>
                        ))
                      ) : (
                        <tr>
                          <td colSpan={5} className="p-12 text-center text-gray-500">
                            <Building2 size={36} className="mx-auto opacity-20 mb-2" />
                            <p className="text-sm font-medium">No contacts match your filters</p>
                            <p className="text-xs text-gray-500 mt-1">Try clearing some filters or searching for something else.</p>
                          </td>
                        </tr>
                      )}
                    </tbody>
                  </table>
                </div>

                {/* Pagination (20 per page) */}
                <div className="flex p-3 md:p-4 border-t border-gray-100 flex-col sm:flex-row justify-between items-center gap-3 bg-gray-50/50">
                  <span className="text-xs md:text-sm text-gray-500 font-medium text-center sm:text-left">
                    Showing <span className="text-text font-semibold">{filteredCompanies.length > 0 ? sponsorStartIndex + 1 : 0}</span>-
                    <span className="text-text font-semibold">{sponsorEndIndex}</span> of <span className="text-text font-semibold">{filteredCompanies.length}</span> contacts
                  </span>

                  <div className="flex items-center gap-2 w-full sm:w-auto justify-between sm:justify-end">
                    <span className="text-xs text-gray-500 mr-2 hidden sm:inline">
                      Page <span className="font-semibold text-gray-700">{safeSponsorPage}</span> of <span className="font-semibold text-gray-700">{sponsorTotalPages}</span>
                    </span>

                    <Button
                      variant="outline"
                      size="sm"
                      disabled={safeSponsorPage <= 1}
                      onClick={() => setSponsorPage(safeSponsorPage - 1)}
                      className="flex-1 sm:flex-none text-xs rounded-lg h-11 md:h-9 px-3"
                    >
                      Prev
                    </Button>

                    <span className="text-xs text-gray-600 font-medium sm:hidden">
                      {safeSponsorPage} / {sponsorTotalPages}
                    </span>

                    <Button
                      variant="outline"
                      size="sm"
                      disabled={safeSponsorPage >= sponsorTotalPages}
                      onClick={() => setSponsorPage(safeSponsorPage + 1)}
                      className="flex-1 sm:flex-none text-xs rounded-lg h-11 md:h-9 px-3"
                    >
                      Next
                    </Button>
                  </div>
                </div>
              </Card>
            </div>
          );
        })()}

        {/* TAB 3: LOGISTICS */}
        {activeTab === 'logistics' && (() => {
          const filteredResources = resources.filter((res) => logisticsTypeFilter === 'all' || res.type === logisticsTypeFilter);

          return (
            <div className="space-y-6">
              <div className="flex justify-between items-center flex-wrap gap-4">
                <div>
                  <h2 className="font-bold text-lg text-text">Resource & Logistics Log</h2>
                  <p className="text-xs text-gray-500">Materials, venues, and accommodation bookings requested for this event.</p>
                </div>
                {canWrite && (
                  <Button size="sm" className="min-h-11" onClick={() => navigate(`/teams/logistics/add?event=${event.id}`)}>
                    <Plus size={14} className="mr-1" /> Add Logistics Request
                  </Button>
                )}
              </div>

              {unlinkedResources > 0 && (
                <p className="text-sm text-gray-600 bg-white rounded-xl border border-gray-100 p-3">
                  {unlinkedResources} logistics {unlinkedResources === 1 ? 'item has' : 'items have'} no event yet.{' '}
                  <Link to="/teams/logistics" className="inline-block py-2.5 text-primary font-semibold underline">See all logistics</Link>. To list one here, edit it in the Database and choose this event.
                </p>
              )}

              {/* Type Filter Chips */}
              <div className="flex items-center gap-2 overflow-x-auto pb-1">
                <span className="text-xs font-semibold text-gray-500 shrink-0 flex items-center gap-1">
                  <Filter size={12} /> Type:
                </span>
                {[{ value: 'all', label: 'All Types' }, ...LOGISTICS_TYPES].map((t) => (
                  <button
                    key={t.value}
                    aria-pressed={logisticsTypeFilter === t.value}
                    onClick={() => setLogisticsTypeFilter(t.value)}
                    className={clsx(
                      "px-3 py-1.5 min-h-11 md:min-h-0 rounded-xl text-xs font-bold transition-all whitespace-nowrap",
                      logisticsTypeFilter === t.value
                        ? "bg-primary text-white shadow-sm"
                        : "bg-gray-100 text-gray-600 hover:bg-gray-200"
                    )}
                  >
                    {t.label}
                  </button>
                ))}
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                {filteredResources.length > 0 ? (
                  filteredResources.map((res) => (
                    <Card key={res.id} className="p-5 border-0 shadow-lg rounded-2xl bg-white space-y-4">
                      <div className="flex justify-between items-start gap-2">
                        <div className="flex items-center gap-2 min-w-0">
                          <ResourceIcon type={res.type} />
                          <h3 className="font-bold text-text truncate">{res.name}</h3>
                        </div>
                        <Badge variant={statusVariant(res.status)} className="shrink-0">
                          {res.status ?? 'pending'}
                        </Badge>
                      </div>
                      <div className="space-y-2 text-xs md:text-sm">
                        <div className="flex justify-between py-0.5 border-b border-gray-50">
                          <span className="text-gray-500">Resource Type</span>
                          <span className="font-semibold text-text capitalize">{res.type}</span>
                        </div>
                        <div className="flex justify-between py-0.5">
                          <span className="text-gray-500">Assigned To</span>
                          <span className="font-semibold text-text">{ownerName(res)}</span>
                        </div>
                      </div>
                    </Card>
                  ))
                ) : (
                  <div className="col-span-full py-12 text-center text-gray-500">
                    <AlertCircle size={32} className="mx-auto text-gray-300 mb-2" />
                    <p className="text-sm">
                      {resources.length === 0 ? 'No logistics linked to this event yet.' : 'No logistics of this type.'}
                    </p>
                  </div>
                )}
              </div>
            </div>
          );
        })()}

    

        {/* TAB 5: DOCUMENTS */}
        {activeTab === 'documents' && (
          <div className="space-y-6 max-w-4xl">
            {season.id !== TEMPLATE_SEASON && (
              <p className="p-3 bg-amber-50 text-amber-900 text-sm rounded-xl border border-amber-200">
                These texts were written for {TEMPLATE_SEASON}. Check the dates and the edition before you send them.
              </p>
            )}
            {copied === 'failed' && <p role="alert" className="text-sm text-red-700">Copying was blocked by the browser. Select the text and copy it by hand.</p>}
            <div className="glass-card p-4 md:p-6 space-y-4 bg-white">
              <div className="flex flex-wrap gap-3 justify-between items-start">
                <h2 className="font-semibold text-lg flex items-center gap-2">
                  <span className="w-8 h-8 rounded-full bg-blue-100 text-blue-600 flex items-center justify-center text-sm">1</span>
                  Sponsorship Request Letter
                </h2>
                <Button onClick={() => copy('letter', letter.text)} disabled={!letter.ready} size="sm" className="shadow-lg min-h-11 md:min-h-0 text-xs shrink-0">
                  {copied === 'letter' ? <><Check size={14} className="mr-1" /> Copied</> : <><Copy size={14} className="mr-1" /> Copy Letter</>}
                </Button>
              </div>
              <div className="bg-white border px-4 py-3 rounded-lg text-gray-600 text-sm font-medium h-32 overflow-y-auto whitespace-pre-wrap leading-relaxed shadow-inner">
                {letter.text}
                {letter.url && <a href={letter.url} target="_blank" rel="noreferrer" className="block text-primary underline mt-1">Open the Drive folder</a>}
              </div>
            </div>

            <div className="glass-card p-4 md:p-6 space-y-4 bg-white">
              <div className="flex flex-wrap gap-3 justify-between items-start">
                <h2 className="font-semibold text-lg flex items-center gap-2">
                  <span className="w-8 h-8 rounded-full bg-green-100 text-green-600 flex items-center justify-center text-sm">2</span>
                  Email Outreach Template
                </h2>
                <Button onClick={() => copy('email', email)} size="sm" className="shadow-lg min-h-11 md:min-h-0 text-xs shrink-0">
                  {copied === 'email' ? <><Check size={14} className="mr-1" /> Copied</> : <><Copy size={14} className="mr-1" /> Copy Email</>}
                </Button>
              </div>
              <div className="bg-white border px-4 py-3 rounded-lg text-gray-600 text-sm font-medium h-32 overflow-y-auto whitespace-pre-wrap leading-relaxed shadow-inner border-green-50">
                {email}
              </div>
            </div>

            <div className="glass-card p-4 md:p-6 space-y-4 bg-white">
              <h2 className="font-semibold text-lg flex items-center gap-2">
                <span className="w-8 h-8 rounded-full bg-purple-100 text-purple-600 flex items-center justify-center text-sm">3</span>
                Official Logo Brand Asset
              </h2>
              <p className="text-sm text-gray-500">Download the official event logo asset for flyers, proposals, and banners.</p>
              {logo ? (
                <a
                  href={logo}
                  download
                  className="w-full inline-flex items-center justify-center gap-2 px-5 py-2.5 rounded-xl font-medium bg-primary text-white hover:bg-primary/90 shadow-md"
                >
                  <Download size={18} /> Download Logo
                </a>
              ) : (
                <p className="text-sm font-medium text-gray-600">No logo available.</p>
              )}
            </div>
          </div>
        )}

        {/* TAB 5: STATISTICS */}
        {activeTab === 'stats' && (() => {
          // Real calculations from database state
          const totalCompanies = companies.length || 1;
          const contactedCompanies = companies.filter(c => c.status === 'contacted').length;
          const pendingCompanies = companies.filter(c => c.status === 'pending').length;
          const signedCompanies = companies.filter(c => c.status === 'signed').length;
          const rejectedCompanies = companies.filter(c => c.status === 'rejected').length;

          const contactedPct = Math.round((contactedCompanies / totalCompanies) * 100);
          const pendingPct = Math.round((pendingCompanies / totalCompanies) * 100);
          const signedPct = Math.round((signedCompanies / totalCompanies) * 100);
          const rejectedPct = Math.round((rejectedCompanies / totalCompanies) * 100);

          const totalResources = resources.length || 1;
          const bookedResources = resources.filter(r => r.status === 'booked').length;
          const logisticsPct = Math.round((bookedResources / totalResources) * 100);

          // Signed contracts, split into four equal periods by the date they were added
          const weekBuckets = [0, 0, 0, 0];
          const signedList = companies.filter(c => c.status === 'signed');
          
          if (signedList.length > 0) {
            const sortedDates = signedList
              .map(c => new Date(c.created_at).getTime())
              .sort((a, b) => a - b);
            const firstDate = sortedDates[0];
            const lastDate = sortedDates[sortedDates.length - 1];
            const timeSpan = Math.max(lastDate - firstDate, 1000 * 60 * 60 * 24 * 28); // at least 28 days

            signedList.forEach(c => {
              const t = new Date(c.created_at).getTime();
              const ratio = (t - firstDate) / timeSpan;
              const idx = Math.min(3, Math.floor(ratio * 4));
              weekBuckets[idx] += 1;
            });
          }

          const maxWeekly = Math.max(...weekBuckets, 1);
          // Generate SVG points: viewBox 0 0 400 100
          const xPos = [20, 140, 260, 380];
          const yPos = weekBuckets.map(val => Math.round(85 - (val / maxWeekly) * 65));
          const pathD = `M ${xPos[0]},${yPos[0]} C ${xPos[0]+40},${yPos[0]} ${xPos[1]-40},${yPos[1]} ${xPos[1]},${yPos[1]} C ${xPos[1]+40},${yPos[1]} ${xPos[2]-40},${yPos[2]} ${xPos[2]},${yPos[2]} C ${xPos[2]+40},${yPos[2]} ${xPos[3]-40},${yPos[3]} ${xPos[3]},${yPos[3]}`;

          return (
            <div className="space-y-6">
              {/* Stat Summary Cards */}
              <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                <Card className="p-4 border-0 shadow-md bg-white rounded-2xl space-y-1">
                  <span className="text-[11px] font-bold text-gray-500 uppercase tracking-wider block">Total Outreach</span>
                  <p className="text-xl md:text-2xl font-black text-text">{companies.length}</p>
                  <span className="text-[11px] text-gray-500 font-medium">Sponsors Targeted</span>
                </Card>
                <Card className="p-4 border-0 shadow-md bg-white rounded-2xl space-y-1">
                  <span className="text-[11px] font-bold text-gray-500 uppercase tracking-wider block">Signed Deals</span>
                  <p className="text-xl md:text-2xl font-black text-emerald-600">{signedCompanies}</p>
                  <span className="text-[11px] text-emerald-700 font-bold">{signedPct}% Conversion</span>
                </Card>
                <Card className="p-4 border-0 shadow-md bg-white rounded-2xl space-y-1">
                  <span className="text-[11px] font-bold text-gray-500 uppercase tracking-wider block">Active Pipeline</span>
                  <p className="text-xl md:text-2xl font-black text-blue-600">{pendingCompanies + contactedCompanies}</p>
                  <span className="text-[11px] text-blue-700 font-bold">{pendingPct + contactedPct}% In-Progress</span>
                </Card>
                <Card className="p-4 border-0 shadow-md bg-white rounded-2xl space-y-1">
                  <span className="text-[11px] font-bold text-gray-500 uppercase tracking-wider block">Logistics Booked</span>
                  <p className="text-xl md:text-2xl font-black text-purple-600">{bookedResources} / {resources.length}</p>
                  <span className="text-[11px] text-purple-700 font-bold">{logisticsPct}% Secured</span>
                </Card>
              </div>

              {/* Main Charts Row */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                {/* Signed contracts over time */}
                <Card className="p-6 border-0 shadow-lg rounded-2xl bg-white space-y-4 flex flex-col justify-between">
                  <div>
                    <div className="flex justify-between items-center flex-wrap gap-2">
                      <h2 className="font-bold text-lg text-text">Signed Contracts</h2>
                      <Badge variant="success" className="text-[11px] font-bold uppercase">{signedCompanies} signed</Badge>
                    </div>
                    <p className="text-xs text-gray-500 mt-0.5">In four equal periods, by the date each company was added.</p>
                  </div>
                  
                  <div className="w-full h-40 pt-4 relative">
                    <svg viewBox="0 0 400 100" aria-hidden="true" className="w-full h-full overflow-visible">
                      <defs>
                        <linearGradient id="chartGradient" x1="0" y1="0" x2="0" y2="1">
                          <stop offset="0%" stopColor="#127dbb" stopOpacity="0.3" />
                          <stop offset="100%" stopColor="#127dbb" stopOpacity="0.0" />
                        </linearGradient>
                      </defs>
                      <path
                        d={`${pathD} L 380,95 L 20,95 Z`}
                        fill="url(#chartGradient)"
                      />
                      <path
                        d={pathD}
                        fill="none"
                        stroke="#127dbb"
                        strokeWidth="3.5"
                        strokeLinecap="round"
                      />
                      {xPos.map((x, i) => (
                        <g key={i}>
                          <circle cx={x} cy={yPos[i]} r="5" fill="#127dbb" />
                          <circle cx={x} cy={yPos[i]} r="2.5" fill="#ffffff" />
                        </g>
                      ))}
                    </svg>
                  </div>

                  <div className="grid grid-cols-4 text-center text-[11px] font-bold text-gray-500 border-t border-gray-100 pt-3">
                    {weekBuckets.map((val, idx) => (
                      <div key={idx} className="space-y-0.5">
                        <span className="block text-gray-500 uppercase">Period {idx + 1}</span>
                        <span className="block text-xs font-black text-text">{val} {val === 1 ? 'deal' : 'deals'}</span>
                      </div>
                    ))}
                  </div>
                </Card>

                {/* Real DB Operational Distribution */}
                <Card className="p-6 border-0 shadow-lg rounded-2xl bg-white space-y-5">
                  <div>
                    <h2 className="font-bold text-lg text-text">Operational Distribution</h2>
                    <p className="text-xs text-gray-500 mt-0.5">Share of each status for this event.</p>
                  </div>

                  <div className="space-y-4">
                    {/* Signed */}
                    <div className="space-y-1">
                      <div className="flex justify-between text-xs font-semibold">
                        <span className="text-gray-600">Sponsorship Signed ({signedCompanies}/{companies.length})</span>
                        <span className="text-emerald-600 font-bold">{signedPct}%</span>
                      </div>
                      <div className="w-full bg-gray-100 h-2.5 rounded-full overflow-hidden">
                        <div className="bg-emerald-500 h-2.5 rounded-full transition-all duration-500" style={{ width: `${signedPct}%` }}></div>
                      </div>
                    </div>

                    {/* Pending & Contacted */}
                    <div className="space-y-1">
                      <div className="flex justify-between text-xs font-semibold">
                        <span className="text-gray-600">In-Progress Pipeline ({pendingCompanies + contactedCompanies}/{companies.length})</span>
                        <span className="text-primary font-bold">{pendingPct + contactedPct}%</span>
                      </div>
                      <div className="w-full bg-gray-100 h-2.5 rounded-full overflow-hidden">
                        <div className="bg-primary h-2.5 rounded-full transition-all duration-500" style={{ width: `${pendingPct + contactedPct}%` }}></div>
                      </div>
                    </div>

                    {/* Logistics Procurement */}
                    <div className="space-y-1">
                      <div className="flex justify-between text-xs font-semibold">
                        <span className="text-gray-600">Logistics Procurement ({bookedResources}/{resources.length})</span>
                        <span className="text-purple-600 font-bold">{logisticsPct}%</span>
                      </div>
                      <div className="w-full bg-gray-100 h-2.5 rounded-full overflow-hidden">
                        <div className="bg-purple-500 h-2.5 rounded-full transition-all duration-500" style={{ width: `${logisticsPct}%` }}></div>
                      </div>
                    </div>

                    {/* Rejected / Closed */}
                    <div className="space-y-1">
                      <div className="flex justify-between text-xs font-semibold">
                        <span className="text-gray-600">Closed / Declined Leads ({rejectedCompanies}/{companies.length})</span>
                        <span className="text-gray-500 font-bold">{rejectedPct}%</span>
                      </div>
                      <div className="w-full bg-gray-100 h-2.5 rounded-full overflow-hidden">
                        <div className="bg-gray-300 h-2.5 rounded-full transition-all duration-500" style={{ width: `${rejectedPct}%` }}></div>
                      </div>
                    </div>
                  </div>
                </Card>
              </div>
            </div>
          );
        })()}

      </div>

      {isEditing && <EventFormModal item={event} onClose={() => setIsEditing(false)} onSaved={reload} />}
    </div>
  );
};
