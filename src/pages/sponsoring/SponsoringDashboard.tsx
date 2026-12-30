import { useCallback, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { Plus, Search, ArrowLeft, X } from 'lucide-react';
import { clsx } from 'clsx';
import { Card } from '../../components/ui/Card';
import { Badge } from '../../components/ui/Badge';
import { Button } from '../../components/ui/Button';
import { PageState } from '../../components/ui/States';
import { useLoad } from '../../hooks/useLoad';
import { useAccess } from '../../lib/access';
import { loadContacts, loadEvents, methodLabel, ownerName, statusVariant } from '../../lib/data';
import { advancedMatch } from '../../utils/search';

export const SponsoringDashboard = () => {
  const navigate = useNavigate();
  const eventId = Number(useParams().eventId);
  const { season, canWrite } = useAccess();
  const [searchTerm, setSearchTerm] = useState('');
  const [activeFilter, setActiveFilter] = useState<string>('all');
  const load = useCallback(async () => {
    const event = (await loadEvents(season.id)).find((e) => e.id === eventId);
    if (!event) throw new Error(`This event is not in ${season.name}.`);
    return { event, companies: await loadContacts('companies', season.id, eventId) };
  }, [season.id, season.name, eventId]);
  const { data, error, reload } = useLoad(load);

  if (!data) return <PageState error={error} reload={reload} />;
  const { event, companies } = data;

  const filteredData = companies.filter(c => {
    const matchesSearch = advancedMatch(c, searchTerm);
    const matchesFilter = activeFilter === 'all' || c.status === activeFilter;
    return matchesSearch && matchesFilter;
  });

  // Calculate statistics
  const contacted = companies.filter(c => c.status === 'contacted').length;
  const pending = companies.filter(c => c.status === 'pending').length;
  const signed = companies.filter(c => c.status === 'signed').length;
  const rejected = companies.filter(c => c.status === 'rejected').length;

  return (
    <div className="space-y-6 md:space-y-8 px-1 md:px-0 w-full max-w-7xl mx-auto pb-12">
      <div className="flex flex-col gap-3">
        <button 
          onClick={() => navigate('/teams/sponsoring')}
          className="flex items-center gap-1.5 min-h-11 text-gray-500 hover:text-text text-xs md:text-sm font-semibold transition-colors w-fit"
        >
          <ArrowLeft size={16} /> Back to Sponsoring Events
        </button>
        
        <div className="flex flex-col md:flex-row md:justify-between md:items-end gap-4">
          <div className="space-y-1">
            <h1 className="text-2xl md:text-3xl font-extrabold text-text tracking-tight">{event.name} Sponsoring</h1>
            <p className="text-xs md:text-sm text-gray-500">Manage all corporate outreach, pipelines, and contracts.</p>
          </div>
          {canWrite && <Button
            onClick={() => navigate(`/teams/sponsoring/${eventId}/add`)} 
            className="shadow-lg shrink-0 rounded-xl"
          >
            <Plus size={16} className="mr-1" /> Add Partner Contract
          </Button>}
        </div>
      </div>

      {/* Visual Funnel Cards */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        {[
          { name: 'Contacted', count: contacted, color: 'border-blue-500 bg-blue-50/20 text-blue-700', value: 'contacted' },
          { name: 'Pending Review', count: pending, color: 'border-amber-500 bg-amber-50/20 text-amber-700', value: 'pending' },
          { name: 'Signed Contract', count: signed, color: 'border-emerald-500 bg-emerald-50/20 text-emerald-700', value: 'signed' },
          { name: 'Rejected', count: rejected, color: 'border-rose-500 bg-rose-50/20 text-rose-700', value: 'rejected' }
        ].map(stage => (
          <button
            key={stage.name}
            aria-pressed={activeFilter === stage.value}
            onClick={() => setActiveFilter(activeFilter === stage.value ? 'all' : stage.value)}
            className={clsx(
              "p-4 border-l-4 rounded-xl text-left shadow-sm hover:shadow-md transition-all space-y-1 relative bg-white",
              stage.color,
              activeFilter === stage.value ? 'ring-2 ring-primary/20 scale-[1.02]' : ''
            )}
          >
            <span className="text-[11px] md:text-xs font-bold uppercase tracking-wider block ">{stage.name}</span>
            <span className="text-xl md:text-2xl font-black block mt-1">{stage.count}</span>
          </button>
        ))}
      </div>

      <Card className="border-0 shadow-lg rounded-2xl overflow-hidden bg-white">
        {/* Table Controls */}
        <div className="p-4 md:p-5 border-b border-gray-100 flex flex-col md:flex-row gap-3 md:gap-4 items-center justify-between">
          <div className="relative flex-1 w-full">
            <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 text-gray-500 w-4 h-4" />
            <input aria-label="Search companies"
              
              type="text" 
              placeholder="Search by company, contact person, email, phone, status..." 
              className="w-full pl-10 pr-10 h-11 rounded-xl border border-gray-200 focus:border-primary outline-none text-xs md:text-sm transition-all"
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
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
          
          <div className="flex gap-2 w-full md:w-auto">
            <button 
              onClick={() => setActiveFilter('all')}
              className={clsx(
                "px-3 py-2 min-h-11 md:min-h-0 text-xs font-bold rounded-lg transition-all",
                activeFilter === 'all' ? 'bg-primary text-white' : 'bg-gray-100 text-gray-500 hover:bg-gray-200'
              )}
            >
              All Leads
            </button>
            <button 
              onClick={() => setActiveFilter('signed')}
              className={clsx(
                "px-3 py-2 min-h-11 md:min-h-0 text-xs font-bold rounded-lg transition-all",
                activeFilter === 'signed' ? 'bg-emerald-700 text-white' : 'bg-gray-100 text-gray-500 hover:bg-gray-200'
              )}
            >
              Signed Only
            </button>
          </div>
        </div>

        {/* Table representation */}
        {filteredData.length === 0 ? (
          <div className="text-center py-12 text-gray-500 text-sm font-medium">No company records match the current filters.</div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse text-xs md:text-sm">
              <thead className="bg-gray-50 text-gray-500 font-bold border-b border-gray-100">
                <tr>
                  <th className="p-4 pl-6">Company</th>
                  <th className="p-4">Outreach Status</th>
                  <th className="p-4">Contact Method</th>
                  <th className="p-4 pr-6">Assigned Representative</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100 font-medium">
                {filteredData.map((item) => (
                  <tr key={item.id} className="hover:bg-gray-50/50 transition-colors">
                    <td className="p-4 pl-6 font-bold text-text">{item.name}</td>
                    <td className="p-4">
                      <Badge variant={statusVariant(item.status)} className="capitalize">
                        {item.status || 'Pending'}
                      </Badge>
                    </td>
                    <td className="p-4 text-gray-500 ">{methodLabel(item.contact_method)}</td>
                    <td className="p-4 pr-6 text-gray-500">{ownerName(item)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </Card>
    </div>
  );
};
