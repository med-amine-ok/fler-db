import { useCallback, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Search, Filter, Plus, Database as DatabaseIcon, Loader2, Edit2, Trash2, X } from 'lucide-react';
import { clsx } from 'clsx';
import { Button } from '../components/ui/Button';
import { Card } from '../components/ui/Card';
import { Badge } from '../components/ui/Badge';
import { Modal } from '../components/ui/Modal';
import { Sheet } from '../components/ui/Sheet';
import { ErrorNote, PageState } from '../components/ui/States';
import { ContactForm } from '../components/ContactForm';
import { supabase } from '../lib/supabase';
import { useAccess } from '../lib/access';
import { METHODS, errorMessage, loadContacts, loadEvents, loadPeople, methodLabel, ownerName, statusVariant, type Contact, type Kind } from '../lib/data';
import { advancedMatch } from '../utils/search';
import { useDebounce } from '../hooks/useDebounce';
import { useLoad } from '../hooks/useLoad';

const TABS = [
  { name: 'Companies', one: 'Company', type: null },
  { name: 'Hotels', one: 'Hotel', type: 'hotel' },
  { name: 'Salles', one: 'Salle', type: 'salle' },
  { name: 'Goodies', one: 'Goodies', type: 'goodies' },
  { name: 'Foods', one: 'Food', type: 'food' },
  { name: 'Passages', one: 'Passage', type: 'passage' },
] as const;

const SORTS = [
  { value: 'newest', label: 'Newest' },
  { value: 'oldest', label: 'Oldest' },
  { value: 'alphabetical', label: 'A-Z' },
  { value: 'status', label: 'Status' },
  { value: 'event', label: 'Event' },
] as const;

const ITEMS_PER_PAGE = 30;

export const Database = () => {
  const navigate = useNavigate();
  const { season, canWrite, canEdit } = useAccess();
  const [tab, setTab] = useState<(typeof TABS)[number]>(TABS[0]);
  const activeTab = tab.name;
  const kind: Kind = tab.type ? 'logistics' : 'companies';
  const [searchTerm, setSearchTerm] = useState('');
  const debouncedSearchTerm = useDebounce(searchTerm, 300);
  const [currentPage, setCurrentPage] = useState(1);
  const [isFilterOpen, setIsFilterOpen] = useState(false);
  const [sortBy, setSortBy] = useState<(typeof SORTS)[number]['value']>('newest');
  const [editingItem, setEditingItem] = useState<Contact | null>(null);
  const [selectedUsers, setSelectedUsers] = useState<string[]>([]);
  const [userFilterSearch, setUserFilterSearch] = useState('');
  const [selectedContactMethod, setSelectedContactMethod] = useState<string | null>(null);
  const [selectedEvent, setSelectedEvent] = useState<string | null>(null);
  const [confirmDeleteItem, setConfirmDeleteItem] = useState<Contact | null>(null);
  const [deleting, setDeleting] = useState(false);
  const [deleteError, setDeleteError] = useState<string>();

  const loadRows = useCallback(() => loadContacts(kind, season.id), [kind, season.id]);
  const { data: rows, error, reload } = useLoad(loadRows);
  const loadFilters = useCallback(() => Promise.all([loadEvents(season.id), loadPeople(season.id)]), [season.id]);
  const { data: [events, users] = [[], []] } = useLoad(loadFilters);
  const loading = !rows;

  const hasActiveFilters = Boolean(selectedUsers.length > 0 || selectedEvent || selectedContactMethod);

  // Changing what is listed always goes back to the first page.
  const filterBy = <T,>(set: (value: T) => void) => (value: T) => {
    set(value);
    setCurrentPage(1);
  };

  const resetFilters = () => {
    setSelectedUsers([]);
    setUserFilterSearch('');
    setSelectedEvent(null);
    setSelectedContactMethod(null);
    setSortBy('newest');
    setCurrentPage(1);
  };

  const toggleUser = (userId: string) => {
    setCurrentPage(1);
    setSelectedUsers(prev => (prev.includes(userId) ? prev.filter(id => id !== userId) : [...prev, userId]));
  };

  const handleDelete = async (item: Contact) => {
    setDeleting(true);
    const { data, error } = await supabase.from(kind).delete().eq('id', item.id).select('id');
    setDeleting(false);
    if (error) return setDeleteError(errorMessage(error));
    if (!data.length) return setDeleteError('Nothing was deleted. You may no longer have access to this record.');
    setConfirmDeleteItem(null);
    reload();
  };

  const askDelete = (item: Contact) => {
    setDeleteError(undefined);
    setConfirmDeleteItem(item);
  };

  const filteredData = (rows ?? []).filter(item => {
    if (tab.type && item.type !== tab.type) return false;
    const matchesSearch = advancedMatch(item, debouncedSearchTerm);
    const matchesUser =
      selectedUsers.length === 0 ||
      (selectedUsers.includes('unassigned') && !item.assigned_user_id) ||
      (item.assigned_user_id && selectedUsers.includes(item.assigned_user_id));
    const matchesContactMethod = !selectedContactMethod || item.contact_method === selectedContactMethod;
    const matchesEvent = !selectedEvent || (item.event_id && String(item.event_id) === String(selectedEvent));
    return matchesSearch && matchesUser && matchesContactMethod && matchesEvent;
  }).sort((a, b) => {
    switch (sortBy) {
      case 'newest':
        return new Date(b.created_at).getTime() - new Date(a.created_at).getTime();
      case 'oldest':
        return new Date(a.created_at).getTime() - new Date(b.created_at).getTime();
      case 'alphabetical':
        return (a.name || '').localeCompare(b.name || '');
      case 'status':
        return (a.status || '').localeCompare(b.status || '');
      case 'event':
        return (a.events?.name || '').localeCompare(b.events?.name || '');
      default:
        return 0;
    }
  });

  const totalPages = Math.ceil(filteredData.length / ITEMS_PER_PAGE) || 1;
  const safePage = Math.min(Math.max(currentPage, 1), totalPages);
  const startIndex = (safePage - 1) * ITEMS_PER_PAGE;
  const endIndex = Math.min(startIndex + ITEMS_PER_PAGE, filteredData.length);
  const paginatedData = filteredData.slice(startIndex, endIndex);

  const handleAdd = () =>
    navigate(tab.type ? `/teams/logistics/add?type=${tab.type}` : '/teams/sponsoring/global/add');

  const renderActions = (item: Contact) =>
    canEdit(item) && (
      <div className="flex justify-end gap-1">
        <button
          className="w-9 h-9 flex items-center justify-center text-primary hover:bg-primary/10 rounded-md transition-colors"
          onClick={() => setEditingItem(item)}
          aria-label={`Edit ${item.name}`}
        >
          <Edit2 size={16} />
        </button>
        <button
          className="w-9 h-9 flex items-center justify-center text-red-600 hover:bg-red-50 rounded-md transition-colors"
          onClick={() => askDelete(item)}
          aria-label={`Delete ${item.name}`}
        >
          <Trash2 size={16} />
        </button>
      </div>
    );

  const renderOwner = (item: Contact) => (
    <div className="flex items-center gap-2 min-w-0">
      <div className="w-6 h-6 rounded-full bg-primary/10 flex items-center justify-center text-[11px] font-bold text-primary shrink-0">
        {ownerName(item).charAt(0)}
      </div>
      <span className="truncate text-xs font-medium text-gray-600">{ownerName(item)}</span>
    </div>
  );

  const empty = (
    <div className="flex flex-col items-center gap-2 py-12 md:py-16 text-gray-500">
      <DatabaseIcon size={40} className="opacity-20" />
      <p className="text-sm">No records found for {activeTab}</p>
    </div>
  );

  const renderTable = () => {
    const th = 'text-left py-3 md:py-4 px-3 lg:px-5 font-semibold text-gray-500 text-xs uppercase tracking-wider whitespace-nowrap';
    const td = 'py-3 px-3 lg:px-5 text-sm text-gray-600 truncate';
    return (
      <table className="w-full table-fixed">
        <thead>
          <tr className="border-b border-gray-100 bg-gray-50/50">
            <th className={clsx(th, 'w-[28%] lg:w-[22%]')}>{tab.type ? 'Name' : 'Company'}</th>
            <th className={clsx(th, 'w-[13%]')}>Event</th>
            <th className={clsx(th, 'w-[15%]')}>Status</th>
            <th className={clsx(th, 'w-[12%]')}>Method</th>
            <th className={clsx(th, 'hidden lg:table-cell w-[14%]')}>Notes</th>
            <th className={clsx(th, 'w-[17%] lg:w-[16%]')}>Assigned</th>
            <th className="w-24"><span className="sr-only">Actions</span></th>
          </tr>
        </thead>
        <tbody className="divide-y divide-gray-50">
          {paginatedData.map((item) => (
            <tr key={item.id} className="hover:bg-primary/[0.02] transition-colors">
              <td className={clsx(td, 'font-semibold text-gray-900')} title={item.name}>{item.name}</td>
              <td className={td}>{item.events?.name || '-'}</td>
              <td className={td}>
                <Badge variant={statusVariant(item.status)} className="text-[11px] tracking-tight px-2 py-0.5">{item.status || 'Pending'}</Badge>
              </td>
              <td className={td}>{methodLabel(item.contact_method)}</td>
              <td className={clsx(td, 'hidden lg:table-cell text-xs italic')} title={item.notes || ''}>{item.notes || '-'}</td>
              <td className={td}>{renderOwner(item)}</td>
              <td className="px-2 py-2">{renderActions(item)}</td>
            </tr>
          ))}
        </tbody>
      </table>
    );
  };

  const renderMobileCards = () => paginatedData.map((item) => (
    <Card key={item.id} className="p-4 flex flex-col gap-3 border-0 shadow-sm rounded-xl">
      <div className="flex items-start justify-between gap-2">
        <div className="min-w-0">
          <h2 className="font-bold text-text text-base break-words">{item.name}</h2>
          <p className="text-xs text-gray-500 mt-0.5">{item.events?.name || 'No event'}</p>
        </div>
        <Badge variant={statusVariant(item.status)} className="shrink-0">{item.status || 'Pending'}</Badge>
      </div>

      <div className="grid grid-cols-2 gap-2 text-sm text-gray-600 border-t border-gray-50 pt-3">
        <div className="min-w-0">
          <span className="block text-xs text-gray-500">Method</span>
          <span>{methodLabel(item.contact_method)}</span>
        </div>
        <div className="min-w-0">
          <span className="block text-xs text-gray-500 mb-0.5">Assigned To</span>
          {renderOwner(item)}
        </div>
        {item.notes && <p className="col-span-2 text-xs italic line-clamp-2 break-words">{item.notes}</p>}
      </div>

      {canEdit(item) && (
        <div className="flex gap-2">
          <Button size="sm" variant="outline" className="flex-1 h-11 gap-2 border-primary/20 text-primary" onClick={() => setEditingItem(item)}>
            <Edit2 size={14} /> Edit
          </Button>
          <Button size="sm" variant="outline" className="flex-1 h-11 gap-2 border-red-200 text-red-600 hover:bg-red-50" onClick={() => askDelete(item)}>
            <Trash2 size={14} /> Delete
          </Button>
        </div>
      )}
    </Card>
  ));

  return (
    <div className="space-y-4 md:space-y-6 w-full px-1 md:px-0">
      <div className="flex flex-col gap-4 md:gap-0 md:flex-row md:items-end md:justify-between">
        <div className="space-y-1 md:space-y-2">
          <h1 className="text-2xl md:text-4xl font-bold text-text tracking-tight">Database</h1>
        </div>
        {canWrite && (
          <Button onClick={handleAdd} className="gap-2 shadow-lg shadow-primary/25 text-sm md:text-base rounded-xl">
            <Plus size={18} /> Add {tab.one}
          </Button>
        )}
      </div>

      <Card className="flex flex-col min-h-[60vh] md:min-h-[70vh] border-0 shadow-lg rounded-2xl overflow-hidden bg-transparent md:bg-white shadow-none md:shadow-lg">
        {/* Toolbar */}
        <div className="p-0 md:p-5 border-none md:border-b border-gray-100 flex flex-col gap-4 md:gap-6 justify-between bg-transparent md:bg-white mb-4 md:mb-0">
          <div className="flex gap-1 p-1.5 bg-gray-100 md:bg-gray-50 rounded-xl overflow-x-auto max-w-full hide-scrollbar">
            {TABS.map(t => (
              <button
                key={t.name}
                aria-pressed={tab === t}
                onClick={() => filterBy(setTab)(t)}
                className={clsx(
                  "px-3 md:px-4 py-2 min-h-11 rounded-lg text-xs md:text-sm font-semibold transition-all whitespace-nowrap flex-shrink-0",
                  tab === t ? "bg-white text-text shadow-sm" : "text-gray-600 hover:text-text hover:bg-gray-200/50"
                )}
              >
                {t.name}
              </button>
            ))}
          </div>

          <div className="flex gap-2 md:gap-3 w-full">
            <div className="relative flex-1">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-500 w-5 h-5" />
              <input
                type="text"
                aria-label="Search records"
                placeholder="Search by name, contact, notes..."
                className="w-full pl-9 md:pl-10 pr-9 h-11 rounded-xl border border-gray-200 focus:border-primary outline-none text-sm transition-all shadow-sm md:shadow-none"
                value={searchTerm}
                onChange={(e) => filterBy(setSearchTerm)(e.target.value)}
              />
              {searchTerm && (
                <button
                  type="button"
                  onClick={() => setSearchTerm('')}
                  className="absolute right-0 top-1/2 -translate-y-1/2 p-3 text-gray-500 hover:text-gray-600 transition-colors"
                  aria-label="Clear search"
                >
                  <X size={16} />
                </button>
              )}
            </div>
            <Button
              variant={hasActiveFilters ? "primary" : "outline"}
              aria-label="Filters"
              className={clsx("w-12 h-11 px-0 shrink-0 rounded-xl shadow-sm md:shadow-none relative", !hasActiveFilters && "bg-white border-gray-200")}
              onClick={() => setIsFilterOpen(true)}
            >
              <Filter size={16} className="md:w-5 md:h-5" />
              {hasActiveFilters && (
                <span className="absolute -top-1 -right-1 w-2.5 h-2.5 bg-red-500 rounded-full ring-2 ring-white" />
              )}
            </Button>
          </div>
        </div>

        {error && loading ? (
          <PageState error={error} reload={reload} />
        ) : loading ? (
          <div className="py-16"><Loader2 className="animate-spin mx-auto text-primary" size={30} aria-label="Loading" /></div>
        ) : filteredData.length === 0 ? empty : (
          <>
            <div className="hidden md:block flex-1">{renderTable()}</div>
            <div className="md:hidden space-y-3 pb-4">{renderMobileCards()}</div>
          </>
        )}

        {/* Pagination */}
        <div className="flex p-3 md:p-4 border-t border-gray-100 flex-col sm:flex-row justify-between items-center gap-3 bg-gray-50/50">
          <span className="text-xs md:text-sm text-gray-500 font-medium text-center sm:text-left">
            Showing <span className="text-text font-semibold">{filteredData.length > 0 ? startIndex + 1 : 0}</span>-
            <span className="text-text font-semibold">{endIndex}</span> of <span className="text-text font-semibold">{filteredData.length}</span> records
          </span>

          <div className="flex items-center gap-2 w-full sm:w-auto justify-between sm:justify-end">
            <span className="text-xs text-gray-500 mr-2 hidden sm:inline">
              Page <span className="font-semibold text-gray-700">{safePage}</span> of <span className="font-semibold text-gray-700">{totalPages}</span>
            </span>

            <Button
              variant="outline"
              size="sm"
              disabled={safePage <= 1}
              onClick={() => setCurrentPage(safePage - 1)}
              className="flex-1 sm:flex-none h-11 md:h-9 text-sm rounded-lg"
            >
              Prev
            </Button>

            <span className="text-xs text-gray-600 font-medium sm:hidden">
              {safePage} / {totalPages}
            </span>

            <Button
              variant="outline"
              size="sm"
              disabled={safePage >= totalPages}
              onClick={() => setCurrentPage(safePage + 1)}
              className="flex-1 sm:flex-none h-11 md:h-9 text-sm rounded-lg"
            >
              Next
            </Button>
          </div>
        </div>
      </Card>

      <Sheet isOpen={isFilterOpen} onClose={() => setIsFilterOpen(false)} title="Filters">
        <div className="space-y-6">
          <div>
            <p className="text-sm font-medium text-gray-700 mb-2">Sort By</p>
            <div className="flex gap-2 flex-wrap">
              {SORTS.map(o => (
                <Button key={o.value} size="sm" aria-pressed={sortBy === o.value} variant={sortBy === o.value ? 'primary' : 'outline'} onClick={() => filterBy(setSortBy)(o.value)} className="rounded-full min-h-11">
                  {o.label}
                </Button>
              ))}
            </div>
          </div>

          <div>
            <label htmlFor="filter-event" className="text-sm font-medium text-gray-700 mb-2 block">Filter by Event</label>
            <select
              id="filter-event"
              className="w-full px-4 h-11 rounded-lg border border-gray-200 outline-none focus:border-primary bg-white text-sm"
              value={selectedEvent || ''}
              onChange={(e) => filterBy(setSelectedEvent)(e.target.value || null)}
            >
              <option value="">All Events</option>
              {events.map(event => (
                <option key={event.id} value={String(event.id)}>{event.name}</option>
              ))}
            </select>
          </div>

          <div>
            <div className="flex items-center justify-between mb-2">
              <p className="text-sm font-medium text-gray-700">Filter by User</p>
              {selectedUsers.length > 0 && (
                <button
                  type="button"
                  onClick={() => filterBy(setSelectedUsers)([])}
                  className="text-xs text-primary hover:underline font-medium"
                >
                  Clear ({selectedUsers.length})
                </button>
              )}
            </div>

            <div className="relative mb-2">
              <Search className="absolute left-2.5 top-1/2 -translate-y-1/2 text-gray-500 w-3.5 h-3.5" />
              <input
                type="text"
                aria-label="Search user name"
                placeholder="Search user name..."
                value={userFilterSearch}
                onChange={(e) => setUserFilterSearch(e.target.value)}
                className="w-full pl-8 pr-9 h-11 rounded-lg border border-gray-200 focus:border-primary outline-none text-xs transition-all bg-white"
              />
              {userFilterSearch && (
                <button
                  type="button"
                  aria-label="Clear user search"
                  onClick={() => setUserFilterSearch('')}
                  className="absolute right-0 top-1/2 -translate-y-1/2 p-3.5 text-gray-500 hover:text-gray-600"
                >
                  <X size={13} />
                </button>
              )}
            </div>

            <div className="space-y-1.5 max-h-52 overflow-y-auto pr-1">
              {users
                .filter(u => (u.full_name || '').toLowerCase().includes(userFilterSearch.toLowerCase()))
                .map(user => {
                  const isSelected = selectedUsers.includes(user.user_id);
                  return (
                    <label
                      key={user.user_id}
                      className={clsx(
                        "flex items-center gap-2.5 p-2 rounded-xl border cursor-pointer transition-all text-sm select-none",
                        isSelected
                          ? "bg-primary/5 border-primary/40 text-gray-900 font-medium"
                          : "bg-white border-gray-100 hover:bg-gray-50 text-gray-700"
                      )}
                    >
                      <input
                        type="checkbox"
                        checked={isSelected}
                        onChange={() => toggleUser(user.user_id)}
                        className="w-4 h-4 rounded border-gray-300 text-primary focus:ring-primary accent-primary"
                      />
                      <div className="w-6 h-6 rounded-full bg-primary/10 flex items-center justify-center text-[11px] font-bold text-primary shrink-0">
                        {(user.full_name || 'U').charAt(0).toUpperCase()}
                      </div>
                      <span className="truncate flex-1 text-sm">{user.full_name || user.email}</span>
                    </label>
                  );
                })}

              {('unassigned'.includes(userFilterSearch.toLowerCase()) || !userFilterSearch) && (
                <label
                  className={clsx(
                    "flex items-center gap-2.5 p-2 rounded-xl border cursor-pointer transition-all text-sm select-none",
                    selectedUsers.includes('unassigned')
                      ? "bg-primary/5 border-primary/40 text-gray-900 font-medium"
                      : "bg-white border-gray-100 hover:bg-gray-50 text-gray-700"
                  )}
                >
                  <input
                    type="checkbox"
                    checked={selectedUsers.includes('unassigned')}
                    onChange={() => toggleUser('unassigned')}
                    className="w-4 h-4 rounded border-gray-300 text-primary focus:ring-primary accent-primary"
                  />
                  <div className="w-6 h-6 rounded-full bg-gray-100 flex items-center justify-center text-[11px] font-bold text-gray-500 shrink-0">
                    U
                  </div>
                  <span className="truncate flex-1 text-xs text-gray-500 italic">Unassigned</span>
                </label>
              )}

              {users.filter(u => (u.full_name || '').toLowerCase().includes(userFilterSearch.toLowerCase())).length === 0 &&
                !('unassigned'.includes(userFilterSearch.toLowerCase())) && (
                  <p className="text-center py-4 text-xs text-gray-500">No users found</p>
              )}
            </div>
          </div>

          <div>
            <p className="text-sm font-medium text-gray-700 mb-2">Filter by Contact Method</p>
            <div className="flex gap-2 flex-wrap">
              {METHODS.map(({ value, label }) => (
                <Button
                  key={value}
                  size="sm"
                  aria-pressed={selectedContactMethod === value}
                  variant={selectedContactMethod === value ? 'primary' : 'outline'}
                  onClick={() => filterBy(setSelectedContactMethod)(selectedContactMethod === value ? null : value)}
                  className="rounded-full min-h-11"
                >
                  {label}
                </Button>
              ))}
            </div>
          </div>

          <div className="pt-4 mt-auto flex gap-2">
            {hasActiveFilters && (
              <Button variant="outline" className="flex-1 border-gray-200" onClick={resetFilters}>
                Reset
              </Button>
            )}
            <Button className="flex-1" onClick={() => setIsFilterOpen(false)}>Show {filteredData.length} records</Button>
          </div>
        </div>
      </Sheet>

      <Modal
        isOpen={!!confirmDeleteItem}
        onClose={() => setConfirmDeleteItem(null)}
        title="Delete Record"
        size="sm"
        footer={
          <div className="flex gap-3">
            <Button variant="outline" className="flex-1" onClick={() => setConfirmDeleteItem(null)} disabled={deleting}>Cancel</Button>
            <Button className="flex-1 bg-red-600 hover:bg-red-700" onClick={() => confirmDeleteItem && handleDelete(confirmDeleteItem)} disabled={deleting}>
              {deleting ? <Loader2 className="animate-spin" size={16} /> : 'Delete'}
            </Button>
          </div>
        }
      >
        <div className="space-y-3">
          <ErrorNote>{deleteError}</ErrorNote>
          <p className="text-sm text-gray-600 break-words">
            Are you sure you want to delete <span className="font-semibold text-gray-800">{confirmDeleteItem?.name}</span>? This action cannot be undone.
          </p>
        </div>
      </Modal>

      <Sheet isOpen={!!editingItem} onClose={() => setEditingItem(null)} title={`Edit ${tab.one}`}>
        {editingItem && (
          <div className="max-w-2xl mx-auto">
            <ContactForm
              kind={kind}
              item={editingItem}
              onSaved={() => {
                setEditingItem(null);
                reload();
              }}
            />
          </div>
        )}
      </Sheet>
    </div>
  );
};
